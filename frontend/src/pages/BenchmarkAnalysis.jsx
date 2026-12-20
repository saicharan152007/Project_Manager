import React, { useState } from 'react';
import {
  Play,
  Loader2,
  Info,
  Award,
  Timer,
  HardDrive,
  Gauge,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import StatCard from '../components/StatCard';

const DP_COLOR = '#10b981';
const GREEDY_COLOR = '#f59e0b';

function ChartCard({ title, subtitle, unit, data, dataKey, valueFormatter }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 20, left: 4, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155', fontWeight: 600 }} />
            <YAxis tick={{ fontSize: 11, fill: '#64748b' }} unit={unit ? ` ${unit}` : ''} />
            <Tooltip
              formatter={(value) => [
                valueFormatter ? valueFormatter(value) : `${value}${unit ? ` ${unit}` : ''}`,
                title,
              ]}
              contentStyle={{
                borderRadius: '0.5rem',
                borderColor: '#cbd5e1',
                fontSize: '12px',
              }}
            />
            <Bar dataKey={dataKey} radius={[8, 8, 0, 0]} maxBarSize={90}>
              {data.map((entry, idx) => (
                <Cell key={idx} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function BenchmarkAnalysis({
  packages,
  capacity,
  benchmark,
  onRunBenchmark,
}) {
  const [warmupRuns, setWarmupRuns] = useState(3);
  const [measuredRuns, setMeasuredRuns] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRun = async () => {
    setError('');
    setLoading(true);
    try {
      await onRunBenchmark({
        capacity,
        warmup_runs: Number(warmupRuns),
        measured_runs: Number(measuredRuns),
      });
    } catch (err) {
      setError(err.message || 'Benchmark failed.');
    } finally {
      setLoading(false);
    }
  };

  const priorityData = benchmark
    ? [
        { name: '0/1 Knapsack DP', value: benchmark.dp.total_priority, color: DP_COLOR },
        { name: 'Greedy Ratio', value: benchmark.greedy.total_priority, color: GREEDY_COLOR },
      ]
    : [];

  const timeData = benchmark
    ? [
        { name: '0/1 Knapsack DP', value: benchmark.dp.execution_time_us, color: DP_COLOR },
        { name: 'Greedy Ratio', value: benchmark.greedy.execution_time_us, color: GREEDY_COLOR },
      ]
    : [];

  const memoryData = benchmark
    ? [
        { name: '0/1 Knapsack DP', value: benchmark.dp.memory_peak_kb, color: DP_COLOR },
        { name: 'Greedy Ratio', value: benchmark.greedy.memory_peak_kb, color: GREEDY_COLOR },
      ]
    : [];

  const utilizationData = benchmark
    ? [
        { name: '0/1 Knapsack DP', value: benchmark.dp.capacity_utilization, color: DP_COLOR },
        { name: 'Greedy Ratio', value: benchmark.greedy.capacity_utilization, color: GREEDY_COLOR },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Configuration Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:flex-row xl:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Benchmark Analysis</h2>
          <p className="text-xs text-slate-500">
            Compares DP and Greedy on identical input ({packages.length} packages,{' '}
            {capacity} kg capacity) using <code>time.perf_counter_ns()</code> and
            isolated <code>tracemalloc</code> sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            Warm-up Runs
            <input
              type="number"
              min="0"
              max="20"
              value={warmupRuns}
              onChange={(e) => setWarmupRuns(e.target.value)}
              className="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-center text-xs font-semibold text-slate-900"
            />
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            Measured Runs
            <input
              type="number"
              min="1"
              max="50"
              value={measuredRuns}
              onChange={(e) => setMeasuredRuns(e.target.value)}
              className="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-center text-xs font-semibold text-slate-900"
            />
          </label>
          <button
            onClick={handleRun}
            disabled={loading || packages.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            Run Live Benchmark
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Methodology Note */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <div className="space-y-1">
          <p className="font-semibold">Measurement Methodology &amp; Caveat</p>
          <p className="text-blue-800/90">
            Execution time is averaged across repeated runs using{' '}
            <code>time.perf_counter_ns()</code> after warm-up runs to reduce cache
            and interpreter jitter. Memory consumption is measured in separate
            isolated <code>tracemalloc</code> sessions for each algorithm and
            represents <strong>approximate Python heap allocation peaks</strong>{' '}
            only (it excludes OS-level RSS and C interpreter overhead).
          </p>
        </div>
      </div>

      {!benchmark ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Timer className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-bold text-slate-800">
            No live benchmark results yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Click <strong>Run Live Benchmark</strong> to execute both algorithms on
            the backend with real measurements and render the Recharts comparisons.
          </p>
        </div>
      ) : (
        <>
          {/* Summary KPI Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Optimality Gap"
              value={`${benchmark.comparison.optimality_gap_absolute} pts`}
              subtext={`${benchmark.comparison.optimality_gap_percent}% below DP optimal`}
              icon={Award}
              tone={
                benchmark.comparison.optimality_gap_absolute > 0
                  ? 'amber'
                  : 'emerald'
              }
            />
            <StatCard
              label="DP Avg Time"
              value={`${benchmark.dp.execution_time_us} µs`}
              subtext={`${Math.round(benchmark.dp.execution_time_ns).toLocaleString()} ns (${benchmark.measured_runs} runs)`}
              icon={Timer}
              tone="emerald"
            />
            <StatCard
              label="Greedy Avg Time"
              value={`${benchmark.greedy.execution_time_us} µs`}
              subtext={
                benchmark.comparison.greedy_speedup_over_dp
                  ? `${benchmark.comparison.greedy_speedup_over_dp}× faster than DP`
                  : `${Math.round(benchmark.greedy.execution_time_ns).toLocaleString()} ns`
              }
              icon={Timer}
              tone="amber"
            />
            <StatCard
              label="Peak Memory Ratio"
              value={
                benchmark.comparison.memory_ratio_dp_to_greedy
                  ? `${benchmark.comparison.memory_ratio_dp_to_greedy}×`
                  : 'N/A'
              }
              subtext={`DP ${benchmark.dp.memory_peak_kb} KB vs Greedy ${benchmark.greedy.memory_peak_kb} KB`}
              icon={HardDrive}
              tone="blue"
            />
          </div>

          {/* 4 Required Recharts Visualizations */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard
              title="Priority Score Comparison"
              subtitle="Higher is better — DP guarantees optimal value"
              unit="pts"
              data={priorityData}
              dataKey="value"
            />
            <ChartCard
              title="Execution Time Comparison"
              subtitle={`Average across ${benchmark.measured_runs} runs after ${benchmark.warmup_runs} warm-ups (lower is faster)`}
              unit="µs"
              data={timeData}
              dataKey="value"
              valueFormatter={(v) => `${v} µs (${(v / 1000).toFixed(4)} ms)`}
            />
            <ChartCard
              title="Approximate Memory Comparison"
              subtitle="Peak Python heap allocated in separate tracemalloc sessions"
              unit="KB"
              data={memoryData}
              dataKey="value"
            />
            <ChartCard
              title="Capacity Utilization Comparison"
              subtitle={`Percentage of ${benchmark.capacity} kg vehicle capacity used`}
              unit="%"
              data={utilizationData}
              dataKey="value"
              valueFormatter={(v) => `${v}%`}
            />
          </div>

          {/* Detailed Metrics Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Gauge className="h-4 w-4 text-blue-600" />
                Side-by-Side Quantitative Metrics
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Metric</th>
                    <th className="px-5 py-3 text-emerald-700">0/1 Knapsack DP</th>
                    <th className="px-5 py-3 text-amber-700">Greedy Ratio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  <tr>
                    <td className="px-5 py-3 font-medium text-slate-700">Total Priority Score</td>
                    <td className="px-5 py-3 font-mono font-bold text-slate-900">{benchmark.dp.total_priority}</td>
                    <td className="px-5 py-3 font-mono font-bold text-slate-900">{benchmark.greedy.total_priority}</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-slate-700">Total Selected Weight</td>
                    <td className="px-5 py-3 font-mono">{benchmark.dp.total_weight} kg</td>
                    <td className="px-5 py-3 font-mono">{benchmark.greedy.total_weight} kg</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-slate-700">Remaining Capacity</td>
                    <td className="px-5 py-3 font-mono">{benchmark.dp.remaining_capacity} kg</td>
                    <td className="px-5 py-3 font-mono">{benchmark.greedy.remaining_capacity} kg</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-slate-700">Capacity Utilization</td>
                    <td className="px-5 py-3 font-mono">{benchmark.dp.capacity_utilization}%</td>
                    <td className="px-5 py-3 font-mono">{benchmark.greedy.capacity_utilization}%</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-slate-700">Selected / Rejected Count</td>
                    <td className="px-5 py-3 font-mono">{benchmark.dp.selected_count} / {benchmark.dp.rejected_count}</td>
                    <td className="px-5 py-3 font-mono">{benchmark.greedy.selected_count} / {benchmark.greedy.rejected_count}</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-slate-700">Avg Execution Time (perf_counter_ns)</td>
                    <td className="px-5 py-3 font-mono">
                      {Math.round(benchmark.dp.execution_time_ns).toLocaleString()} ns ({benchmark.dp.execution_time_ms} ms)
                    </td>
                    <td className="px-5 py-3 font-mono">
                      {Math.round(benchmark.greedy.execution_time_ns).toLocaleString()} ns ({benchmark.greedy.execution_time_ms} ms)
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-slate-700">Min / Max Execution Time (ns)</td>
                    <td className="px-5 py-3 font-mono">
                      {benchmark.dp.min_time_ns.toLocaleString()} / {benchmark.dp.max_time_ns.toLocaleString()}
                    </td>
                    <td className="px-5 py-3 font-mono">
                      {benchmark.greedy.min_time_ns.toLocaleString()} / {benchmark.greedy.max_time_ns.toLocaleString()}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-slate-700">Approx. Peak Memory (tracemalloc)</td>
                    <td className="px-5 py-3 font-mono">
                      {benchmark.dp.memory_peak_kb} KB ({benchmark.dp.memory_peak_bytes.toLocaleString()} B)
                    </td>
                    <td className="px-5 py-3 font-mono">
                      {benchmark.greedy.memory_peak_kb} KB ({benchmark.greedy.memory_peak_bytes.toLocaleString()} B)
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-slate-700">DP Table Size</td>
                    <td className="px-5 py-3 font-mono">
                      {benchmark.dp.dp_table_dimensions.rows} × {benchmark.dp.dp_table_dimensions.cols}
                    </td>
                    <td className="px-5 py-3 font-mono text-slate-400">N/A (ratio sort)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
