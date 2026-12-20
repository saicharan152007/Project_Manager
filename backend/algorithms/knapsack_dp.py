"""
0/1 Knapsack Dynamic Programming algorithm using a 2D DP table and backtracking.

This module is completely independent of Flask or MongoDB so it can be imported
and tested directly in isolation.
"""

from __future__ import annotations

from typing import Any


def _validate_inputs(packages: list[dict[str, Any]], capacity: int | float) -> int:
    """Validate packages and vehicle capacity, returning integer capacity."""
    if not isinstance(capacity, (int, float)) or isinstance(capacity, bool):
        raise ValueError("Capacity must be a positive number.")
    if capacity <= 0:
        raise ValueError("Capacity must be greater than zero.")
    int_capacity = int(capacity)
    if float(int_capacity) != float(capacity):
        raise ValueError("Capacity must be an integer for exact 2D DP table indexing.")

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
        if float(int(weight)) != float(weight):
            raise ValueError(
                f"Package '{pkg.get('package_id', idx)}' weight must be an integer for exact 2D DP table indexing."
            )
        if priority is None or not isinstance(priority, (int, float)) or isinstance(priority, bool):
            raise ValueError(f"Package at index {idx} has an invalid priority_score: {priority}")
        if priority < 0:
            raise ValueError(f"Package at index {idx} must have priority_score >= 0.")

    return int_capacity


def solve_knapsack_dp(
    packages: list[dict[str, Any]],
    capacity: int,
) -> dict[str, Any]:
    """
    Solve the 0/1 Knapsack problem using a 2D DP table and backtracking.

    Args:
        packages: List of package dicts, each containing at least:
            - package_id (str)
            - weight (int > 0)
            - priority_score (int | float >= 0)
        capacity: Maximum integer carrying capacity of the vehicle (> 0).

    Returns:
        Dictionary containing:
            - algorithm: "0/1 Knapsack Dynamic Programming"
            - selected_packages: list of selected package dicts
            - rejected_packages: list of rejected package dicts
            - total_weight: sum of weights of selected packages
            - total_priority: sum of priority_score of selected packages
            - remaining_capacity: capacity - total_weight
            - capacity_utilization: percentage (0..100) of capacity used
            - dp_table_dimensions: {"rows": n + 1, "cols": capacity + 1}
    """
    cap = _validate_inputs(packages, capacity)
    n = len(packages)

    if n == 0:
        return {
            "algorithm": "0/1 Knapsack Dynamic Programming",
            "selected_packages": [],
            "rejected_packages": [],
            "total_weight": 0,
            "total_priority": 0,
            "remaining_capacity": cap,
            "capacity_utilization": 0.0,
            "dp_table_dimensions": {"rows": 1, "cols": cap + 1},
        }

    # Build 2D DP table: dp[i][w] = max priority using first i packages with capacity w
    dp: list[list[float]] = [[0] * (cap + 1) for _ in range(n + 1)]

    weights = [int(pkg["weight"]) for pkg in packages]
    values = [pkg["priority_score"] for pkg in packages]

    for i in range(1, n + 1):
        w_i = weights[i - 1]
        v_i = values[i - 1]
        prev_row = dp[i - 1]
        curr_row = dp[i]
        for w in range(cap + 1):
            if w_i <= w:
                take = v_i + prev_row[w - w_i]
                skip = prev_row[w]
                curr_row[w] = take if take > skip else skip
            else:
                curr_row[w] = prev_row[w]

    # Backtracking to identify selected and rejected packages
    selected_indices: set[int] = set()
    w = cap
    for i in range(n, 0, -1):
        if dp[i][w] != dp[i - 1][w]:
            idx = i - 1
            selected_indices.add(idx)
            w -= weights[idx]

    selected_packages: list[dict[str, Any]] = []
    rejected_packages: list[dict[str, Any]] = []

    for idx, pkg in enumerate(packages):
        pkg_copy = dict(pkg)
        if idx in selected_indices:
            selected_packages.append(pkg_copy)
        else:
            rejected_packages.append(pkg_copy)

    total_weight = sum(int(p["weight"]) for p in selected_packages)
    total_priority = round(sum(float(p["priority_score"]) for p in selected_packages), 4)
    # Keep integer clean if whole number
    if total_priority.is_integer():
        total_priority = int(total_priority)
    remaining_capacity = cap - total_weight
    capacity_utilization = round((total_weight / cap) * 100.0, 2) if cap > 0 else 0.0

    return {
        "algorithm": "0/1 Knapsack Dynamic Programming",
        "selected_packages": selected_packages,
        "rejected_packages": rejected_packages,
        "total_weight": total_weight,
        "total_priority": total_priority,
        "remaining_capacity": remaining_capacity,
        "capacity_utilization": capacity_utilization,
        "dp_table_dimensions": {"rows": n + 1, "cols": cap + 1},
    }
