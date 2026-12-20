import React, { useMemo, useState } from 'react';
import { Trash2, RefreshCw, ChevronDown, ChevronUp, History } from 'lucide-react';
import { AlgorithmBadge } from '../components/StatusBadge';

export default function OptimizationHistory({
  history,
  onRefresh,
  onDeleteItem,
  onClearAll,
}) {
  const [filterType, setFilterType] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    if (filterType === 'all') return history;
    return history.filter((item) => item.type === filterType);
  }, [history, filterType]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Clear all optimization and benchmark history from MongoDB?')) {
      return;
    }
    await onClearAll();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Optimization History
          </h2>
          <p className="text-xs text-slate-500">
            {filtered.length} persisted run{filtered.length === 1 ? '' : 's'} retrieved
            from MongoDB
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Run Types</option>
            <option value="comparison">Benchmark Comparisons</option>
            <option value="dp">0/1 Knapsack DP</option>
            <option value="greedy">Greedy Ratio</option>
          </select>
          <button
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {history.length > 0 && (
            <button
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* History List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <History className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-bold text-slate-800">
            No history entries found
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Run an optimization or benchmark comparison to log results here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isExpanded = expandedId === item.id;
            return (
              <div
                key={item.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <AlgorithmBadge type={item.type} />
                      <span className="text-xs font-semibold text-slate-700">
                        Capacity: {item.capacity} kg
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-500">
                        {item.package_count} packages
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {new Date(item.timestamp).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    {item.type === 'comparison' ? (
                      <div className="text-right text-xs">
                        <p className="font-semibold text-slate-900">
                          DP {item.dp_summary?.total_priority} vs Greedy{' '}
                          {item.greedy_summary?.total_priority}
                        </p>
                        <p className="text-slate-500">
                          Gap: {item.comparison?.optimality_gap_absolute} pts (
                          {item.comparison?.optimality_gap_percent}%)
                        </p>
                      </div>
                    ) : (
                      <div className="text-right text-xs">
                        <p className="font-semibold text-slate-900">
                          Priority: {item.total_priority}
                        </p>
                        <p className="text-slate-500">
                          Weight: {item.total_weight} kg ({item.capacity_utilization}%)
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                        title="Toggle details"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        onClick={() => onDeleteItem(item.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete entry"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50 px-5 py-4 text-xs text-slate-700">
                    {item.type === 'comparison' ? (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="rounded-lg border border-emerald-200 bg-white p-3">
                          <p className="font-bold text-emerald-800">0/1 Knapsack DP</p>
                          <ul className="mt-2 space-y-1 font-mono">
                            <li>Priority: {item.dp_summary?.total_priority}</li>
                            <li>Weight: {item.dp_summary?.total_weight} kg</li>
                            <li>Utilization: {item.dp_summary?.capacity_utilization}%</li>
                            <li>Avg Time: {item.dp_summary?.execution_time_us} µs</li>
                            <li>Peak Memory: {item.dp_summary?.memory_peak_kb} KB</li>
                          </ul>
                        </div>
                        <div className="rounded-lg border border-amber-200 bg-white p-3">
                          <p className="font-bold text-amber-800">Greedy Ratio</p>
                          <ul className="mt-2 space-y-1 font-mono">
                            <li>Priority: {item.greedy_summary?.total_priority}</li>
                            <li>Weight: {item.greedy_summary?.total_weight} kg</li>
                            <li>Utilization: {item.greedy_summary?.capacity_utilization}%</li>
                            <li>Avg Time: {item.greedy_summary?.execution_time_us} µs</li>
                            <li>Peak Memory: {item.greedy_summary?.memory_peak_kb} KB</li>
                          </ul>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="font-semibold">
                          Selected Packages (
                          {(item.dp_result || item.greedy_result)?.selected_packages
                            ?.length ?? 0}
                          ):
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            (item.dp_result || item.greedy_result)?.selected_packages || []
                          ).map((p) => (
                            <span
                              key={p.package_id}
                              className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[11px]"
                            >
                              {p.package_id}: {p.name} ({p.weight}kg, P:{p.priority_score})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
