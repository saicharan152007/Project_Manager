"""
Flask REST API for Smart Package Selection Manager.

Provides endpoints for:
- Package CRUD & sample data reset
- Vehicle capacity settings
- 0/1 Knapsack DP optimization
- Greedy (priority/weight ratio) optimization
- Side-by-side benchmark comparison (perf_counter_ns + isolated tracemalloc)
- Optimization & benchmark history stored in MongoDB
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId
from flask import Flask, jsonify, request
from flask_cors import CORS
from pymongo.errors import DuplicateKeyError, PyMongoError

from algorithms.benchmark import run_benchmark
from algorithms.greedy import solve_greedy
from algorithms.knapsack_dp import solve_knapsack_dp
from config import Config
from db import check_connection, get_db, initialize_database
from seed_data import SAMPLE_PACKAGES

app = Flask(__name__)
CORS(app)

VALID_CATEGORIES = {
    "Medical",
    "Electronics",
    "Industrial",
    "Perishable",
    "Documents",
    "Retail",
    "General",
}


def _serialize_package(doc: dict[str, Any]) -> dict[str, Any]:
    """Convert a MongoDB package document into a JSON-serializable dict."""
    return {
        "id": str(doc["_id"]),
        "package_id": doc["package_id"],
        "name": doc["name"],
        "weight": doc["weight"],
        "priority_score": doc["priority_score"],
        "destination": doc["destination"],
        "deadline": doc["deadline"],
        "category": doc["category"],
        "ratio": round(float(doc["priority_score"]) / float(doc["weight"]), 4),
        "created_at": doc.get("created_at"),
        "updated_at": doc.get("updated_at"),
    }


def _serialize_history(doc: dict[str, Any]) -> dict[str, Any]:
    """Convert a MongoDB history document into a JSON-serializable dict."""
    out = dict(doc)
    out["id"] = str(out.pop("_id"))
    return out


def _validate_package_payload(
    payload: dict[str, Any],
    require_package_id: bool = True,
) -> tuple[dict[str, Any] | None, str | None]:
    """Validate incoming package JSON payload."""
    if not isinstance(payload, dict):
        return None, "Request body must be a JSON object."

    cleaned: dict[str, Any] = {}

    if require_package_id:
        pkg_id = str(payload.get("package_id", "")).strip()
        if not pkg_id:
            return None, "Package ID is required."
        if len(pkg_id) > 32:
            return None, "Package ID must be 32 characters or fewer."
        cleaned["package_id"] = pkg_id

    name = str(payload.get("name", "")).strip()
    if not name:
        return None, "Package name is required."
    if len(name) > 100:
        return None, "Package name must be 100 characters or fewer."
    cleaned["name"] = name

    weight = payload.get("weight")
    try:
        weight_num = float(weight)
    except (TypeError, ValueError):
        return None, "Weight must be a positive integer."
    if weight_num <= 0 or not weight_num.is_integer():
        return None, "Weight must be a positive integer (e.g., 12)."
    cleaned["weight"] = int(weight_num)

    priority = payload.get("priority_score")
    try:
        priority_num = float(priority)
    except (TypeError, ValueError):
        return None, "Priority score must be a valid non-negative number."
    if priority_num < 0:
        return None, "Priority score must be 0 or greater."
    cleaned["priority_score"] = (
        int(priority_num) if priority_num.is_integer() else round(priority_num, 2)
    )

    destination = str(payload.get("destination", "")).strip()
    if not destination:
        return None, "Destination is required."
    cleaned["destination"] = destination

    deadline = str(payload.get("deadline", "")).strip()
    if not deadline:
        return None, "Deadline is required."
    cleaned["deadline"] = deadline

    category = str(payload.get("category", "General")).strip() or "General"
    cleaned["category"] = category

    return cleaned, None


def _get_current_capacity() -> int:
    db = get_db()
    setting = db["settings"].find_one({"key": "vehicle"})
    if setting and isinstance(setting.get("capacity"), (int, float)):
        return int(setting["capacity"])
    return Config.DEFAULT_CAPACITY


def _parse_capacity_from_request(payload: dict[str, Any] | None) -> tuple[int | None, str | None]:
    if payload and "capacity" in payload and payload["capacity"] is not None:
        raw = payload["capacity"]
        try:
            cap_num = float(raw)
        except (TypeError, ValueError):
            return None, "Capacity must be a positive integer."
        if cap_num <= 0 or not cap_num.is_integer():
            return None, "Capacity must be a positive integer."
        return int(cap_num), None
    return _get_current_capacity(), None


def _load_packages_for_run(payload: dict[str, Any] | None) -> tuple[list[dict[str, Any]], str | None]:
    """Load packages from request body if supplied, otherwise from MongoDB."""
    if payload and isinstance(payload.get("packages"), list):
        return payload["packages"], None

    db = get_db()
    docs = list(db["packages"].find().sort("package_id", 1))
    return [_serialize_package(d) for d in docs], None


@app.errorhandler(PyMongoError)
def handle_mongo_error(exc: PyMongoError):
    return jsonify({"error": "Database error occurred.", "details": str(exc)}), 503


@app.route("/api/health", methods=["GET"])
def health():
    ok, msg = check_connection()
    status_code = 200 if ok else 503
    return (
        jsonify(
            {
                "status": "ok" if ok else "degraded",
                "service": "Smart Package Selection Manager API",
                "database": msg,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
        ),
        status_code,
    )


# ---------------------------------------------------------------------------
# Settings (Vehicle Capacity)
# ---------------------------------------------------------------------------


@app.route("/api/settings", methods=["GET"])
def get_settings():
    db = get_db()
    doc = db["settings"].find_one({"key": "vehicle"})
    return jsonify(
        {
            "capacity": int(doc["capacity"]) if doc else Config.DEFAULT_CAPACITY,
            "updated_at": doc.get("updated_at") if doc else None,
        }
    )


@app.route("/api/settings", methods=["PUT"])
def update_settings():
    payload = request.get_json(silent=True) or {}
    raw_cap = payload.get("capacity")
    try:
        cap_num = float(raw_cap)
    except (TypeError, ValueError):
        return jsonify({"error": "Capacity must be a positive integer."}), 400
    if cap_num <= 0 or not cap_num.is_integer():
        return jsonify({"error": "Capacity must be a positive integer."}), 400
    if cap_num > 100000:
        return jsonify({"error": "Capacity must be 100,000 or less for DP table memory safety."}), 400

    cap = int(cap_num)
    now = datetime.now(timezone.utc).isoformat()
    db = get_db()
    db["settings"].update_one(
        {"key": "vehicle"},
        {"$set": {"capacity": cap, "updated_at": now}},
        upsert=True,
    )
    return jsonify({"capacity": cap, "updated_at": now})


# ---------------------------------------------------------------------------
# Packages CRUD
# ---------------------------------------------------------------------------


@app.route("/api/packages", methods=["GET"])
def list_packages():
    db = get_db()
    docs = list(db["packages"].find().sort("package_id", 1))
    return jsonify([_serialize_package(d) for d in docs])


@app.route("/api/packages/<package_id>", methods=["GET"])
def get_package(package_id: str):
    db = get_db()
    doc = db["packages"].find_one({"package_id": package_id})
    if not doc:
        return jsonify({"error": f"Package '{package_id}' not found."}), 404
    return jsonify(_serialize_package(doc))


@app.route("/api/packages", methods=["POST"])
def create_package():
    payload = request.get_json(silent=True)
    cleaned, err = _validate_package_payload(payload or {}, require_package_id=True)
    if err:
        return jsonify({"error": err}), 400

    now = datetime.now(timezone.utc).isoformat()
    doc = {**cleaned, "created_at": now, "updated_at": now}

    db = get_db()
    try:
        result = db["packages"].insert_one(doc)
    except DuplicateKeyError:
        return (
            jsonify({"error": f"A package with ID '{cleaned['package_id']}' already exists."}),
            409,
        )

    doc["_id"] = result.inserted_id
    return jsonify(_serialize_package(doc)), 201


@app.route("/api/packages/<package_id>", methods=["PUT"])
def update_package(package_id: str):
    payload = request.get_json(silent=True)
    cleaned, err = _validate_package_payload(payload or {}, require_package_id=False)
    if err:
        return jsonify({"error": err}), 400

    now = datetime.now(timezone.utc).isoformat()
    cleaned["updated_at"] = now

    db = get_db()
    existing = db["packages"].find_one({"package_id": package_id})
    if not existing:
        return jsonify({"error": f"Package '{package_id}' not found."}), 404

    db["packages"].update_one({"package_id": package_id}, {"$set": cleaned})
    updated = db["packages"].find_one({"package_id": package_id})
    return jsonify(_serialize_package(updated))


@app.route("/api/packages/<package_id>", methods=["DELETE"])
def delete_package(package_id: str):
    db = get_db()
    result = db["packages"].delete_one({"package_id": package_id})
    if result.deleted_count == 0:
        return jsonify({"error": f"Package '{package_id}' not found."}), 404
    return jsonify({"deleted": True, "package_id": package_id})


@app.route("/api/packages/seed", methods=["POST"])
def reset_sample_packages():
    db = get_db()
    now = datetime.now(timezone.utc).isoformat()
    db["packages"].delete_many({})
    docs = [{**pkg, "created_at": now, "updated_at": now} for pkg in SAMPLE_PACKAGES]
    db["packages"].insert_many(docs)
    saved = list(db["packages"].find().sort("package_id", 1))
    return jsonify(
        {
            "message": f"Loaded {len(saved)} sample packages.",
            "packages": [_serialize_package(d) for d in saved],
        }
    )


# ---------------------------------------------------------------------------
# Optimization & Benchmarking
# ---------------------------------------------------------------------------


@app.route("/api/optimize/dp", methods=["POST"])
def optimize_dp():
    payload = request.get_json(silent=True) or {}
    capacity, err = _parse_capacity_from_request(payload)
    if err:
        return jsonify({"error": err}), 400

    packages, err = _load_packages_for_run(payload)
    if err:
        return jsonify({"error": err}), 400

    try:
        result = solve_knapsack_dp(packages, capacity)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    timestamp = datetime.now(timezone.utc).isoformat()
    record = {
        "type": "dp",
        "timestamp": timestamp,
        "capacity": capacity,
        "package_count": len(packages),
        "total_priority": result["total_priority"],
        "total_weight": result["total_weight"],
        "remaining_capacity": result["remaining_capacity"],
        "capacity_utilization": result["capacity_utilization"],
        "selected_count": len(result["selected_packages"]),
        "rejected_count": len(result["rejected_packages"]),
        "dp_result": result,
    }
    db = get_db()
    inserted = db["optimization_history"].insert_one(record)
    record["_id"] = inserted.inserted_id

    return jsonify({**result, "capacity": capacity, "history_id": str(inserted.inserted_id), "timestamp": timestamp})


@app.route("/api/optimize/greedy", methods=["POST"])
def optimize_greedy():
    payload = request.get_json(silent=True) or {}
    capacity, err = _parse_capacity_from_request(payload)
    if err:
        return jsonify({"error": err}), 400

    packages, err = _load_packages_for_run(payload)
    if err:
        return jsonify({"error": err}), 400

    try:
        result = solve_greedy(packages, capacity)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    timestamp = datetime.now(timezone.utc).isoformat()
    record = {
        "type": "greedy",
        "timestamp": timestamp,
        "capacity": capacity,
        "package_count": len(packages),
        "total_priority": result["total_priority"],
        "total_weight": result["total_weight"],
        "remaining_capacity": result["remaining_capacity"],
        "capacity_utilization": result["capacity_utilization"],
        "selected_count": len(result["selected_packages"]),
        "rejected_count": len(result["rejected_packages"]),
        "greedy_result": result,
    }
    db = get_db()
    inserted = db["optimization_history"].insert_one(record)

    return jsonify({**result, "capacity": capacity, "history_id": str(inserted.inserted_id), "timestamp": timestamp})


@app.route("/api/compare", methods=["POST"])
def compare_algorithms():
    payload = request.get_json(silent=True) or {}
    capacity, err = _parse_capacity_from_request(payload)
    if err:
        return jsonify({"error": err}), 400

    packages, err = _load_packages_for_run(payload)
    if err:
        return jsonify({"error": err}), 400

    try:
        warmup_runs = int(payload.get("warmup_runs", 3))
        measured_runs = int(payload.get("measured_runs", 10))
    except (TypeError, ValueError):
        return jsonify({"error": "warmup_runs and measured_runs must be integers."}), 400

    if warmup_runs < 0 or warmup_runs > 20:
        return jsonify({"error": "warmup_runs must be between 0 and 20."}), 400
    if measured_runs < 1 or measured_runs > 50:
        return jsonify({"error": "measured_runs must be between 1 and 50."}), 400

    try:
        benchmark = run_benchmark(
            packages,
            capacity,
            warmup_runs=warmup_runs,
            measured_runs=measured_runs,
        )
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    timestamp = datetime.now(timezone.utc).isoformat()
    record = {
        "type": "comparison",
        "timestamp": timestamp,
        "capacity": capacity,
        "package_count": len(packages),
        "warmup_runs": warmup_runs,
        "measured_runs": measured_runs,
        "dp_summary": {
            "total_priority": benchmark["dp"]["total_priority"],
            "total_weight": benchmark["dp"]["total_weight"],
            "remaining_capacity": benchmark["dp"]["remaining_capacity"],
            "capacity_utilization": benchmark["dp"]["capacity_utilization"],
            "execution_time_ns": benchmark["dp"]["execution_time_ns"],
            "execution_time_us": benchmark["dp"]["execution_time_us"],
            "execution_time_ms": benchmark["dp"]["execution_time_ms"],
            "memory_peak_bytes": benchmark["dp"]["memory_peak_bytes"],
            "memory_peak_kb": benchmark["dp"]["memory_peak_kb"],
            "selected_count": benchmark["dp"]["selected_count"],
        },
        "greedy_summary": {
            "total_priority": benchmark["greedy"]["total_priority"],
            "total_weight": benchmark["greedy"]["total_weight"],
            "remaining_capacity": benchmark["greedy"]["remaining_capacity"],
            "capacity_utilization": benchmark["greedy"]["capacity_utilization"],
            "execution_time_ns": benchmark["greedy"]["execution_time_ns"],
            "execution_time_us": benchmark["greedy"]["execution_time_us"],
            "execution_time_ms": benchmark["greedy"]["execution_time_ms"],
            "memory_peak_bytes": benchmark["greedy"]["memory_peak_bytes"],
            "memory_peak_kb": benchmark["greedy"]["memory_peak_kb"],
            "selected_count": benchmark["greedy"]["selected_count"],
        },
        "comparison": benchmark["comparison"],
        "benchmark": benchmark,
    }
    db = get_db()
    inserted = db["optimization_history"].insert_one(record)

    return jsonify({**benchmark, "history_id": str(inserted.inserted_id), "timestamp": timestamp})


# ---------------------------------------------------------------------------
# History
# ---------------------------------------------------------------------------


@app.route("/api/history", methods=["GET"])
def get_history():
    limit_raw = request.args.get("limit", "50")
    try:
        limit = max(1, min(200, int(limit_raw)))
    except ValueError:
        limit = 50

    db = get_db()
    docs = list(
        db["optimization_history"]
        .find()
        .sort("timestamp", -1)
        .limit(limit)
    )
    return jsonify([_serialize_history(d) for d in docs])


@app.route("/api/history/<history_id>", methods=["DELETE"])
def delete_history_item(history_id: str):
    try:
        oid = ObjectId(history_id)
    except InvalidId:
        return jsonify({"error": "Invalid history ID."}), 400

    db = get_db()
    result = db["optimization_history"].delete_one({"_id": oid})
    if result.deleted_count == 0:
        return jsonify({"error": "History entry not found."}), 404
    return jsonify({"deleted": True, "id": history_id})


@app.route("/api/history", methods=["DELETE"])
def clear_history():
    db = get_db()
    result = db["optimization_history"].delete_many({})
    return jsonify({"deleted_count": result.deleted_count})


if __name__ == "__main__":
    try:
        initialize_database()
        print("Database initialized with indexes and sample data (if empty).")
    except PyMongoError as exc:
        print(f"Warning: Could not initialize MongoDB on startup: {exc}")
    app.run(host="0.0.0.0", port=Config.PORT, debug=Config.DEBUG)
