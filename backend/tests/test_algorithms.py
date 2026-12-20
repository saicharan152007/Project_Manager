"""Independent unit tests for 0/1 Knapsack DP, Greedy, and Benchmark modules."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from algorithms.benchmark import run_benchmark
from algorithms.greedy import solve_greedy
from algorithms.knapsack_dp import solve_knapsack_dp


class TestAlgorithms(unittest.TestCase):
    def setUp(self) -> None:
        # Classic case where Greedy ratio fails to find the DP optimum:
        # Capacity = 50
        # A: w=10, v=60 (ratio 6.0)
        # B: w=20, v=100 (ratio 5.0)
        # C: w=30, v=120 (ratio 4.0)
        # DP picks B + C (w=50, v=220). Greedy picks A + B (w=30, v=160).
        self.classic_packages = [
            {"package_id": "A", "name": "Pkg A", "weight": 10, "priority_score": 60},
            {"package_id": "B", "name": "Pkg B", "weight": 20, "priority_score": 100},
            {"package_id": "C", "name": "Pkg C", "weight": 30, "priority_score": 120},
        ]

    def test_dp_classic_optimal(self) -> None:
        result = solve_knapsack_dp(self.classic_packages, 50)
        self.assertEqual(result["total_priority"], 220)
        self.assertEqual(result["total_weight"], 50)
        self.assertEqual(result["remaining_capacity"], 0)
        self.assertEqual(result["capacity_utilization"], 100.0)
        selected_ids = {p["package_id"] for p in result["selected_packages"]}
        self.assertEqual(selected_ids, {"B", "C"})
        rejected_ids = {p["package_id"] for p in result["rejected_packages"]}
        self.assertEqual(rejected_ids, {"A"})
        self.assertEqual(result["dp_table_dimensions"], {"rows": 4, "cols": 51})

    def test_greedy_classic_suboptimal(self) -> None:
        result = solve_greedy(self.classic_packages, 50)
        self.assertEqual(result["total_priority"], 160)
        self.assertEqual(result["total_weight"], 30)
        self.assertEqual(result["remaining_capacity"], 20)
        self.assertEqual(result["capacity_utilization"], 60.0)
        selected_ids = {p["package_id"] for p in result["selected_packages"]}
        self.assertEqual(selected_ids, {"A", "B"})

    def test_empty_packages(self) -> None:
        dp_res = solve_knapsack_dp([], 100)
        greedy_res = solve_greedy([], 100)
        self.assertEqual(dp_res["total_priority"], 0)
        self.assertEqual(dp_res["remaining_capacity"], 100)
        self.assertEqual(greedy_res["total_priority"], 0)
        self.assertEqual(greedy_res["remaining_capacity"], 100)

    def test_invalid_inputs_raise(self) -> None:
        with self.assertRaises(ValueError):
            solve_knapsack_dp(self.classic_packages, 0)
        with self.assertRaises(ValueError):
            solve_knapsack_dp([{"package_id": "X", "weight": -5, "priority_score": 10}], 50)
        with self.assertRaises(ValueError):
            solve_greedy(self.classic_packages, -10)

    def test_benchmark_gap_and_metrics(self) -> None:
        bench = run_benchmark(self.classic_packages, 50, warmup_runs=1, measured_runs=3)
        self.assertEqual(bench["dp"]["total_priority"], 220)
        self.assertEqual(bench["greedy"]["total_priority"], 160)
        self.assertEqual(bench["comparison"]["optimality_gap_absolute"], 60)
        self.assertGreater(bench["comparison"]["optimality_gap_percent"], 0)
        self.assertGreater(bench["dp"]["execution_time_ns"], 0)
        self.assertGreater(bench["greedy"]["execution_time_ns"], 0)
        self.assertGreaterEqual(bench["dp"]["memory_peak_bytes"], 0)
        self.assertEqual(len(bench["dp"]["run_times_ns"]), 3)
        self.assertEqual(len(bench["greedy"]["run_times_ns"]), 3)


if __name__ == "__main__":
    unittest.main()
