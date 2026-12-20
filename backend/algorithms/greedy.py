"""
Greedy Package Selection algorithm sorted by priority-to-weight ratio.

This module is completely independent of Flask or MongoDB so it can be imported
and tested directly in isolation.
"""

from __future__ import annotations

from typing import Any


def _validate_inputs(packages: list[dict[str, Any]], capacity: int | float) -> int:
    """Validate packages and vehicle capacity."""
    if not isinstance(capacity, (int, float)) or isinstance(capacity, bool):
        raise ValueError("Capacity must be a positive number.")
    if capacity <= 0:
        raise ValueError("Capacity must be greater than zero.")
    int_capacity = int(capacity)
    if float(int_capacity) != float(capacity):
        raise ValueError("Capacity must be an integer.")

    if not isinstance(packages, list):
        raise ValueError("Packages must be a list of package dictionaries.")

    for idx, pkg in enumerate(packages):
        if not isinstance(pkg, dict):
            raise ValueError(f"Package at index {idx} must be a dictionary.")
        weight = pkg.get("weight")
        priority = pkg.get("priority_score")
        if weight is None or not isinstance(weight, (int, float)) or isinstance(weight, bool):
            raise ValueError(f"Package at index {idx} has an invalid weight: {weight}")
        if weight <= 0:
            raise ValueError(f"Package at index {idx} must have weight > 0.")
        if priority is None or not isinstance(priority, (int, float)) or isinstance(priority, bool):
            raise ValueError(f"Package at index {idx} has an invalid priority_score: {priority}")
        if priority < 0:
            raise ValueError(f"Package at index {idx} must have priority_score >= 0.")

    return int_capacity


def solve_greedy(
    packages: list[dict[str, Any]],
    capacity: int,
) -> dict[str, Any]:
    """
    Solve package selection using a Greedy heuristic sorted by priority-to-weight ratio.

    Packages are sorted in descending order of (priority_score / weight).
    Tie-breakers: higher priority_score first, then lighter weight first.
    Each package is selected if it fits in remaining capacity; otherwise skipped.

    Args:
        packages: List of package dicts containing at least weight and priority_score.
        capacity: Maximum integer carrying capacity of the vehicle (> 0).

    Returns:
        Dictionary containing:
            - algorithm: "Greedy (Priority/Weight Ratio)"
            - selected_packages: list of selected package dicts (with ratio field)
            - rejected_packages: list of rejected package dicts (with ratio field)
            - total_weight: sum of weights of selected packages
            - total_priority: sum of priority_score of selected packages
            - remaining_capacity: capacity - total_weight
            - capacity_utilization: percentage (0..100) of capacity used
    """
    cap = _validate_inputs(packages, capacity)

    if not packages:
        return {
            "algorithm": "Greedy (Priority/Weight Ratio)",
            "selected_packages": [],
            "rejected_packages": [],
            "total_weight": 0,
            "total_priority": 0,
            "remaining_capacity": cap,
            "capacity_utilization": 0.0,
        }

    # Compute priority-to-weight ratio and sort descending
    enriched: list[dict[str, Any]] = []
    for pkg in packages:
        pkg_copy = dict(pkg)
        ratio = float(pkg["priority_score"]) / float(pkg["weight"])
        pkg_copy["ratio"] = round(ratio, 4)
        enriched.append(pkg_copy)

    enriched.sort(
        key=lambda p: (
            p["ratio"],
            float(p["priority_score"]),
            -float(p["weight"]),
        ),
        reverse=True,
    )

    selected_packages: list[dict[str, Any]] = []
    rejected_packages: list[dict[str, Any]] = []
    remaining = cap

    for pkg in enriched:
        w = int(pkg["weight"]) if float(pkg["weight"]).is_integer() else float(pkg["weight"])
        if w <= remaining:
            selected_packages.append(pkg)
            remaining -= w
        else:
            rejected_packages.append(pkg)

    total_weight = sum(p["weight"] for p in selected_packages)
    total_priority = round(sum(float(p["priority_score"]) for p in selected_packages), 4)
    if total_priority.is_integer():
        total_priority = int(total_priority)
    remaining_capacity = round(remaining, 4)
    if isinstance(remaining_capacity, float) and remaining_capacity.is_integer():
        remaining_capacity = int(remaining_capacity)
    capacity_utilization = round((total_weight / cap) * 100.0, 2) if cap > 0 else 0.0

    return {
        "algorithm": "Greedy (Priority/Weight Ratio)",
        "selected_packages": selected_packages,
        "rejected_packages": rejected_packages,
        "total_weight": total_weight,
        "total_priority": total_priority,
        "remaining_capacity": remaining_capacity,
        "capacity_utilization": capacity_utilization,
    }
