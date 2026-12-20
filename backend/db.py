"""MongoDB connection manager using PyMongo."""

from __future__ import annotations

from datetime import datetime, timezone
from pymongo import MongoClient
from pymongo.database import Database
from pymongo.errors import PyMongoError

from config import Config
from seed_data import SAMPLE_PACKAGES

_client: MongoClient | None = None
_db: Database | None = None


def get_db() -> Database:
    """Return the active MongoDB database instance, initializing if needed."""
    global _client, _db
    if _db is None:
        _client = MongoClient(Config.MONGO_URI, serverSelectionTimeoutMS=5000)
        _db = _client[Config.MONGO_DB_NAME]
    return _db


def check_connection() -> tuple[bool, str]:
    """Ping MongoDB to verify live connectivity."""
    try:
        db = get_db()
        db.command("ping")
        return True, "Connected to MongoDB"
    except PyMongoError as exc:
        return False, str(exc)


def initialize_database() -> None:
    """Ensure indexes, default vehicle capacity setting, and sample packages exist."""
    db = get_db()
    packages_col = db["packages"]
    settings_col = db["settings"]
    history_col = db["optimization_history"]

    # Create helpful indexes
    packages_col.create_index("package_id", unique=True)
    history_col.create_index("timestamp")

    # Ensure default settings document exists
    if settings_col.find_one({"key": "vehicle"}) is None:
        settings_col.insert_one(
            {
                "key": "vehicle",
                "capacity": Config.DEFAULT_CAPACITY,
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
        )

    # Seed realistic sample packages only if collection is empty
    if packages_col.count_documents({}) == 0:
        now = datetime.now(timezone.utc).isoformat()
        docs = [
            {**pkg, "created_at": now, "updated_at": now}
            for pkg in SAMPLE_PACKAGES
        ]
        packages_col.insert_many(docs)
