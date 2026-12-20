import React, { useState } from 'react';
import {
  Cpu,
  Zap,
  CheckCircle2,
  XCircle,
  Loader2,
  Grid,
} from 'lucide-react';
import { CategoryBadge } from '../components/StatusBadge';

function ResultPanel({ title, subtitle, result, capacity, accent }) {
  if (!result) return null;

  const isEmerald = accent === 'emerald';
  const barColor = isEmerald ? 'bg-emerald-500' : 'bg-amber-500';
  const badgeBg = isEmerald
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : 'bg-amber-50 text-amber-700 border-amber-200';

  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeBg}`}>
            {title}
          </span>
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>
        {result.dp_table_dimensions && (
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
            <Grid className="h-3.5 w-3.5 text-slate-500" />
            DP Table: {result.dp_table_dimensions.rows} ×{' '}
            {result.dp_table_dimensions.cols}
          </div>
        )}
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-[11px] font-semibold uppercase text-slate-500">
            Total Priority
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {result.total_priority}
          </p>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-[11px] font-semibold uppercase text-slate-500">
            Selected Weight
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {result.total_weight}{' '}
            <span className="text-xs font-normal text-slate-500">kg</span>
          </p>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-[11px] font-semibold uppercase text-slate-500">
            Remaining Cap.
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {result.remaining_capacity}{' '}
            <span className="text-xs font-normal text-slate-500">kg</span>
          </p>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-[11px] font-semibold uppercase text-slate-500">
            Utilization
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {result.capacity_utilization}%
          </p>
        </div>
      </div>

      {/* Progress bar */}
      <div>
        <div className="mb-1 flex justify-between text-xs font-medium text-slate-600">
          <span>
            Capacity Used ({result.total_weight} / {capacity} kg)
          </span>
          <span>{result.capacity_utilization}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${Math.min(100, result.capacity_utilization)}%` }}
          />
        </div>
      </div>

      {/* Selected Packages */}
      <div>
        <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          Selected Packages ({result.selected_packages.length})
        </h4>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
            <thead className="bg-emerald-50/60 font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Weight</th>
                <th className="px-3 py-2">Priority</th>
                <th className="px-3 py-2">Ratio</th>
                <th className="px-3 py-2">Category</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.selected_packages.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-center text-slate-500">
                    No packages selected.
                  </td>
                </tr>
              ) : (
                result.selected_packages.map((p) => (
                  <tr key={p.package_id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono font-semibold text-slate-700">
                      {p.package_id}
                    </td>
                    <td className="px-3 py-2 font-medium text-slate-900">
                      {p.name}
                    </td>
                    <td className="px-3 py-2 font-mono">{p.weight} kg</td>
                    <td className="px-3 py-2 font-mono font-semibold text-emerald-700">
                      {p.priority_score}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-600">
                      {(p.ratio ?? p.priority_score / p.weight).toFixed(2)}
                    </td>
                    <td className="px-3 py-2">
                      <CategoryBadge category={p.category} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rejected Packages */}
      <div>
        <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-700">
          <XCircle className="h-4 w-4 text-rose-500" />
          Rejected Packages ({result.rejected_packages.length})
        </h4>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
            <thead className="bg-slate-50 font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Weight</th>
                <th className="px-3 py-2">Priority</th>
                <th className="px-3 py-2">Ratio</th>
                <th className="px-3 py-2">Category</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.rejected_packages.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-center text-slate-500">
                    All packages were selected.
                  </td>
                </tr>
              ) : (
                result.rejected_packages.map((p) => (
                  <tr key={p.package_id} className="text-slate-600 hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono">{p.package_id}</td>
                    <td className="px-3 py-2">{p.name}</td>
                    <td className="px-3 py-2 font-mono">{p.weight} kg</td>
                    <td className="px-3 py-2 font-mono">{p.priority_score}</td>
                    <td className="px-3 py-2 font-mono">
                      {(p.ratio ?? p.priority_score / p.weight).toFixed(2)}
                    </td>
                    <td className="px-3 py-2">
                      <CategoryBadge category={p.category} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function Optimization({
  packages,
  capacity,
  onRunDP,
  onRunGreedy,
}) {
  const [dpResult, setDpResult] = useState(null);
  const [greedyResult, setGreedyResult] = useState(null);
  const [loadingDP, setLoadingDP] = useState(false);
  const [loadingGreedy, setLoadingGreedy] = useState(false);
  const [error, setError] = useState('');

  const handleRunDP = async () => {
    setError('');
    setLoadingDP(true);
    try {
      const res = await onRunDP(capacity);
      setDpResult(res);
    } catch (err) {
      setError(err.message || 'DP optimization failed.');
    } finally {
      setLoadingDP(false);
    }
  };

  const handleRunGreedy = async () => {
    setError('');
    setLoadingGreedy(true);
    try {
      const res = await onRunGreedy(capacity);
      setGreedyResult(res);
    } catch (err) {
      setError(err.message || 'Greedy optimization failed.');
    } finally {
      setLoadingGreedy(false);
    }
  };

  const handleRunBoth = async () => {
    setError('');
    setLoadingDP(true);
    setLoadingGreedy(true);
    try {
      const [dp, greedy] = await Promise.all([
        onRunDP(capacity),
        onRunGreedy(capacity),
      ]);
      setDpResult(dp);
      setGreedyResult(greedy);
    } catch (err) {
      setError(err.message || 'Optimization failed.');
    } finally {
      setLoadingDP(false);
      setLoadingGreedy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Card */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Package Selection Optimization
          </h2>
          <p className="text-xs text-slate-500">
            Evaluating <strong>{packages.length}</strong> packages against vehicle
            capacity of <strong>{capacity} kg</strong>. Results are saved to MongoDB
            history.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleRunDP}
            disabled={loadingDP || packages.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
          >
            {loadingDP ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Cpu className="h-4 w-4" />
            )}
            Run 0/1 Knapsack DP
          </button>

          <button
            onClick={handleRunGreedy}
            disabled={loadingGreedy || packages.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-600 disabled:opacity-60"
          >
            {loadingGreedy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            Run Greedy Ratio
          </button>

          <button
            onClick={handleRunBoth}
            disabled={loadingDP || loadingGreedy || packages.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60"
          >
            Run Both
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {!dpResult && !greedyResult ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Cpu className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-bold text-slate-800">
            Ready to optimize package loading
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Choose <strong>0/1 Knapsack DP</strong> for the guaranteed mathematically
            optimal selection using a 2D DP table and backtracking, or{' '}
            <strong>Greedy Ratio</strong> for fast priority-to-weight selection.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {dpResult && (
            <ResultPanel
              title="0/1 Knapsack Dynamic Programming"
              subtitle="Exact optimal solution via 2D DP table & backtracking"
              result={dpResult}
              capacity={dpResult.capacity ?? capacity}
              accent="emerald"
            />
          )}
          {greedyResult && (
            <ResultPanel
              title="Greedy (Priority-to-Weight Ratio)"
              subtitle="Fast heuristic sorting descending by priority_score / weight"
              result={greedyResult}
              capacity={greedyResult.capacity ?? capacity}
              accent="amber"
            />
          )}
        </div>
      )}
    </div>
  );
}
