"""
Benchmarking module comparing 0/1 Knapsack DP and Greedy on identical input data.

Uses:
- time.perf_counter_ns() with warm-up runs and repeated measurements
- tracemalloc with separate isolated tracing sessions for each algorithm

This module is independent of Flask and MongoDB for direct unit testing.
"""

from __future__ import annotations

import copy
import time
import tracemalloc
from typing import Any, Callable

from .greedy import solve_greedy
from .knapsack_dp import solve_knapsack_dp


DEFAULT_WARMUP_RUNS = 3
DEFAULT_MEASURED_RUNS = 10


def _benchmark_single_algorithm(
    fn: Callable[[list[dict[str, Any]], int], dict[str, Any]],
    packages: list[dict[str, Any]],
    capacity: int,
    warmup_runs: int,
    measured_runs: int,
) -> dict[str, Any]:
    """Run warm-up, timed executions, and a separate tracemalloc session."""
    # Warm-up runs (not recorded) to stabilize CPU caches & interpreter state
    for _ in range(warmup_runs):
        fn(copy.deepcopy(packages), capacity)

    # Timing runs using time.perf_counter_ns()
    run_times_ns: list[int] = []
    last_result: dict[str, Any] = {}
    for _ in range(measured_runs):
        pkg_input = copy.deepcopy(packages)
        start_ns = time.perf_counter_ns()
        result = fn(pkg_input, capacity)
        end_ns = time.perf_counter_ns()
        run_times_ns.append(end_ns - start_ns)
        last_result = result

    avg_time_ns = round(sum(run_times_ns) / len(run_times_ns), 2)
    min_time_ns = min(run_times_ns)
    max_time_ns = max(run_times_ns)

    # Separate tracemalloc session strictly for memory approximation
    was_tracing = tracemalloc.is_tracing()
    if was_tracing:
        tracemalloc.stop()

    tracemalloc.start()
    try:
        pkg_input = copy.deepcopy(packages)
        fn(pkg_input, capacity)
        current_bytes, peak_bytes = tracemalloc.get_traced_memory()
    finally:
        tracemalloc.stop()

    return {
        "result": last_result,
        "execution_time_ns": avg_time_ns,
        "execution_time_ms": round(avg_time_ns / 1_000_000.0, 4),
        "execution_time_us": round(avg_time_ns / 1_000.0, 2),
        "min_time_ns": min_time_ns,
        "max_time_ns": max_time_ns,
        "run_times_ns": run_times_ns,
        "memory_current_bytes": current_bytes,
        "memory_peak_bytes": peak_bytes,
        "memory_peak_kb": round(peak_bytes / 1024.0, 2),
        "memory_note": (
            "Approximate Python heap allocation peak measured in an isolated "
            "tracemalloc session (excludes C-level interpreter overhead and OS RSS)."
        ),
    }


def run_benchmark(
    packages: list[dict[str, Any]],
    capacity: int,
    warmup_runs: int = DEFAULT_WARMUP_RUNS,
    measured_runs: int = DEFAULT_MEASURED_RUNS,
) -> dict[str, Any]:
    """
    Compare 0/1 Knapsack DP and Greedy on identical input packages and capacity.

    Returns detailed timing, approximate memory, solution quality, utilization,
    and optimality gap metrics for both algorithms.
    """
    if warmup_runs < 0:
        raise ValueError("warmup_runs must be >= 0.")
    if measured_runs < 1:
        raise ValueError("measured_runs must be >= 1.")

    dp_bench = _benchmark_single_algorithm(
        solve_knapsack_dp,
        packages,
        capacity,
        warmup_runs=warmup_runs,
        measured_runs=measured_runs,
    )
    greedy_bench = _benchmark_single_algorithm(
        solve_greedy,
        packages,
        capacity,
        warmup_runs=warmup_runs,
        measured_runs=measured_runs,
    )

    dp_priority = float(dp_bench["result"]["total_priority"])
    greedy_priority = float(greedy_bench["result"]["total_priority"])

    optimality_gap_abs = round(dp_priority - greedy_priority, 4)
    if optimality_gap_abs.is_integer():
        optimality_gap_abs = int(optimality_gap_abs)

    optimality_gap_pct = (
        round(((dp_priority - greedy_priority) / dp_priority) * 100.0, 2)
        if dp_priority > 0
        else 0.0
    )

    dp_time = dp_bench["execution_time_ns"]
    greedy_time = greedy_bench["execution_time_ns"]
    speedup_factor = round(dp_time / greedy_time, 2) if greedy_time > 0 else None

    return {
        "capacity": int(capacity),
        "package_count": len(packages),
        "warmup_runs": warmup_runs,
        "measured_runs": measured_runs,
        "dp": {
            "algorithm": dp_bench["result"]["algorithm"],
            "total_priority": dp_bench["result"]["total_priority"],
            "total_weight": dp_bench["result"]["total_weight"],
            "remaining_capacity": dp_bench["result"]["remaining_capacity"],
            "capacity_utilization": dp_bench["result"]["capacity_utilization"],
            "selected_count": len(dp_bench["result"]["selected_packages"]),
            "rejected_count": len(dp_bench["result"]["rejected_packages"]),
            "selected_packages": dp_bench["result"]["selected_packages"],
            "rejected_packages": dp_bench["result"]["rejected_packages"],
            "dp_table_dimensions": dp_bench["result"]["dp_table_dimensions"],
            "execution_time_ns": dp_bench["execution_time_ns"],
            "execution_time_us": dp_bench["execution_time_us"],
            "execution_time_ms": dp_bench["execution_time_ms"],
            "min_time_ns": dp_bench["min_time_ns"],
            "max_time_ns": dp_bench["max_time_ns"],
            "run_times_ns": dp_bench["run_times_ns"],
            "memory_peak_bytes": dp_bench["memory_peak_bytes"],
            "memory_peak_kb": dp_bench["memory_peak_kb"],
            "memory_current_bytes": dp_bench["memory_current_bytes"],
        },
        "greedy": {
            "algorithm": greedy_bench["result"]["algorithm"],
            "total_priority": greedy_bench["result"]["total_priority"],
            "total_weight": greedy_bench["result"]["total_weight"],
            "remaining_capacity": greedy_bench["result"]["remaining_capacity"],
            "capacity_utilization": greedy_bench["result"]["capacity_utilization"],
            "selected_count": len(greedy_bench["result"]["selected_packages"]),
            "rejected_count": len(greedy_bench["result"]["rejected_packages"]),
            "selected_packages": greedy_bench["result"]["selected_packages"],
            "rejected_packages": greedy_bench["result"]["rejected_packages"],
            "execution_time_ns": greedy_bench["execution_time_ns"],
            "execution_time_us": greedy_bench["execution_time_us"],
            "execution_time_ms": greedy_bench["execution_time_ms"],
            "min_time_ns": greedy_bench["min_time_ns"],
            "max_time_ns": greedy_bench["max_time_ns"],
            "run_times_ns": greedy_bench["run_times_ns"],
            "memory_peak_bytes": greedy_bench["memory_peak_bytes"],
            "memory_peak_kb": greedy_bench["memory_peak_kb"],
            "memory_current_bytes": greedy_bench["memory_current_bytes"],
        },
        "comparison": {
            "optimality_gap_absolute": optimality_gap_abs,
            "optimality_gap_percent": optimality_gap_pct,
            "dp_is_strictly_better": dp_priority > greedy_priority,
            "greedy_matched_optimal": dp_priority == greedy_priority,
            "greedy_speedup_over_dp": speedup_factor,
            "memory_ratio_dp_to_greedy": (
                round(dp_bench["memory_peak_bytes"] / greedy_bench["memory_peak_bytes"], 2)
                if greedy_bench["memory_peak_bytes"] > 0
                else None
            ),
            "utilization_difference_pct": round(
                dp_bench["result"]["capacity_utilization"]
                - greedy_bench["result"]["capacity_utilization"],
                2,
            ),
        },
        "methodology": {
            "timing": (
                f"Average execution time measured with time.perf_counter_ns() across "
                f"{measured_runs} repeated runs after {warmup_runs} warm-up runs."
            ),
            "memory": (
                "Approximate peak Python memory allocated during a single execution, "
                "measured in separate isolated tracemalloc sessions for each algorithm. "
                "tracemalloc tracks Python heap allocations only and excludes OS-level "
                "overhead and non-Python memory, so values are approximate."
            ),
        },
    }
