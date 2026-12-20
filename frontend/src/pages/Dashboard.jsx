import React, { useMemo } from 'react';
import {
  Package,
  Truck,
  Scale,
  Award,
  ArrowRight,
  Cpu,
  BarChart3,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import StatCard from '../components/StatCard';
import { CategoryBadge, AlgorithmBadge } from '../components/StatusBadge';

export default function Dashboard({
  packages,
  capacity,
  history,
  lastBenchmark,
  onNavigate,
}) {
  const stats = useMemo(() => {
    const totalWeight = packages.reduce((sum, p) => sum + Number(p.weight || 0), 0);
    const totalPriority = packages.reduce(
      (sum, p) => sum + Number(p.priority_score || 0),
      0,
    );
    const avgRatio =
      packages.length > 0
        ? (
            packages.reduce(
              (sum, p) => sum + Number(p.priority_score) / Number(p.weight || 1),
              0,
            ) / packages.length
          ).toFixed(2)
        : '0.00';

    const byCategory = {};
    packages.forEach((p) => {
      const cat = p.category || 'General';
      if (!byCategory[cat]) {
        byCategory[cat] = { category: cat, count: 0, weight: 0, priority: 0 };
      }
      byCategory[cat].count += 1;
      byCategory[cat].weight += Number(p.weight || 0);
      byCategory[cat].priority += Number(p.priority_score || 0);
    });

    return {
      totalWeight,
      totalPriority: Math.round(totalPriority * 100) / 100,
      avgRatio,
      categoryData: Object.values(byCategory).sort((a, b) => b.priority - a.priority),
    };
  }, [packages]);

  const overloadRatio =
    capacity > 0 ? Math.round((stats.totalWeight / capacity) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-blue-900 p-6 text-white shadow-sm md:flex-row md:items-center">
        <div>
          <span className="inline-flex items-center rounded-full bg-blue-500/20 px-2.5 py-0.5 text-xs font-semibold text-blue-200 ring-1 ring-inset ring-blue-400/30">
            Logistics Optimization Control Center
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight">
            Smart Package Selection Manager
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">
            Manage delivery cargo in MongoDB, run exact{' '}
            <strong className="text-white">0/1 Knapsack Dynamic Programming</strong>{' '}
            and <strong className="text-white">Greedy Ratio</strong> heuristics, and
            benchmark performance with real backend timing and memory profiling.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => onNavigate('optimization')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500"
          >
            <Cpu className="h-4 w-4" />
            Run Optimizer
          </button>
          <button
            onClick={() => onNavigate('benchmark')}
            className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
          >
            <BarChart3 className="h-4 w-4" />
            Benchmark Algorithms
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Packages"
          value={packages.length}
          subtext={`${stats.categoryData.length} active categories`}
          icon={Package}
          tone="blue"
        />
        <StatCard
          label="Vehicle Capacity"
          value={`${capacity} kg`}
          subtext={`${overloadRatio}% demand-to-capacity ratio`}
          icon={Truck}
          tone="indigo"
        />
        <StatCard
          label="Total Cargo Weight"
          value={`${stats.totalWeight} kg`}
          subtext={
            stats.totalWeight > capacity
              ? `${stats.totalWeight - capacity} kg exceeds capacity (selection needed)`
              : 'All packages fit within capacity'
          }
          icon={Scale}
          tone={stats.totalWeight > capacity ? 'amber' : 'emerald'}
        />
        <StatCard
          label="Total Priority Pool"
          value={stats.totalPriority}
          subtext={`Avg ratio: ${stats.avgRatio} priority/kg`}
          icon={Award}
          tone="emerald"
        />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Category Priority Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Cargo Priority &amp; Weight by Category
              </h3>
              <p className="text-xs text-slate-500">
                Live breakdown from MongoDB package inventory
              </p>
            </div>
            <button
              onClick={() => onNavigate('packages')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Manage Packages <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {stats.categoryData.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
              No packages available. Add packages or load sample data.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.categoryData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '0.5rem',
                      borderColor: '#cbd5e1',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="priority" name="Total Priority" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="weight" name="Total Weight (kg)" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Latest Benchmark Snapshot */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Latest Benchmark Snapshot
            </h3>
            <button
              onClick={() => onNavigate('benchmark')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View Full
            </button>
          </div>

          {lastBenchmark ? (
            <div className="flex flex-1 flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 p-3.5">
                  <p className="text-xs font-semibold text-emerald-700">
                    0/1 Knapsack DP (Optimal)
                  </p>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-emerald-900">
                      {lastBenchmark.dp.total_priority}
                    </span>
                    <span className="text-xs font-medium text-emerald-700">
                      {lastBenchmark.dp.total_weight} / {lastBenchmark.capacity} kg ({lastBenchmark.dp.capacity_utilization}%)
                    </span>
                  </div>
                </div>

                <div className="rounded-lg border border-amber-100 bg-amber-50/60 p-3.5">
                  <p className="text-xs font-semibold text-amber-700">
                    Greedy Ratio Heuristic
                  </p>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-amber-900">
                      {lastBenchmark.greedy.total_priority}
                    </span>
                    <span className="text-xs font-medium text-amber-700">
                      {lastBenchmark.greedy.total_weight} / {lastBenchmark.capacity} kg ({lastBenchmark.greedy.capacity_utilization}%)
                    </span>
                  </div>
                </div>

                <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  <div className="flex justify-between py-1">
                    <span>Optimality Gap</span>
                    <span className="font-bold text-slate-900">
                      {lastBenchmark.comparison.optimality_gap_absolute} pts (
                      {lastBenchmark.comparison.optimality_gap_percent}%)
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>DP Avg Time</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {lastBenchmark.dp.execution_time_us} µs
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>Greedy Avg Time</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {lastBenchmark.greedy.execution_time_us} µs
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => onNavigate('benchmark')}
                className="w-full rounded-lg border border-slate-200 bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Open Benchmark Analysis
              </button>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 p-6 text-center">
              <BarChart3 className="h-8 w-8 text-slate-400" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                No benchmark run yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Run a live comparison to see real DP vs. Greedy execution metrics.
              </p>
              <button
                onClick={() => onNavigate('benchmark')}
                className="mt-4 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Run Benchmark Now
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Grid: Recent History + High Priority Cargo */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Recent Optimization Runs
            </h3>
            <button
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {history.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No optimization history recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {history.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <AlgorithmBadge type={item.type} />
                      <span className="text-xs text-slate-500">
                        Cap: {item.capacity} kg
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                      <Clock className="h-3 w-3" />
                      {new Date(item.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    {item.type === 'comparison' ? (
                      <p className="text-xs font-semibold text-slate-800">
                        DP {item.dp_summary?.total_priority} vs Greedy{' '}
                        {item.greedy_summary?.total_priority}
                      </p>
                    ) : (
                      <p className="text-xs font-semibold text-slate-800">
                        Priority: {item.total_priority}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-500">
                      {item.package_count} packages
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Top Priority-to-Weight Packages
            </h3>
            <span className="text-xs text-slate-500">Greedy candidates</span>
          </div>
          <div className="divide-y divide-slate-100">
            {[...packages]
              .sort(
                (a, b) =>
                  b.priority_score / b.weight - a.priority_score / a.weight,
              )
              .slice(0, 5)
              .map((pkg) => (
                <div
                  key={pkg.package_id}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {pkg.name}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-500">
                        {pkg.package_id}
                      </span>
                      <CategoryBadge category={pkg.category} />
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-xs font-bold text-blue-700">
                      {(pkg.priority_score / pkg.weight).toFixed(2)} pts/kg
                    </p>
                    <p className="text-[11px] text-slate-500">
                      P:{pkg.priority_score} / W:{pkg.weight}kg
                    </p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
