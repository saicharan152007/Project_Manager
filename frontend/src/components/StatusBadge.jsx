import React from 'react';

const CATEGORY_STYLES = {
  Medical: 'bg-rose-50 text-rose-700 border-rose-200',
  Electronics: 'bg-blue-50 text-blue-700 border-blue-200',
  Industrial: 'bg-amber-50 text-amber-700 border-amber-200',
  Perishable: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Documents: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Retail: 'bg-purple-50 text-purple-700 border-purple-200',
  General: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function CategoryBadge({ category }) {
  const style = CATEGORY_STYLES[category] || CATEGORY_STYLES.General;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style}`}
    >
      {category || 'General'}
    </span>
  );
}

export function AlgorithmBadge({ type }) {
  const map = {
    dp: {
      label: '0/1 Knapsack DP',
      style: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    greedy: {
      label: 'Greedy Ratio',
      style: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    comparison: {
      label: 'Benchmark Compare',
      style: 'bg-blue-50 text-blue-700 border-blue-200',
    },
  };
  const cfg = map[type] || {
    label: type,
    style: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.style}`}
    >
      {cfg.label}
    </span>
  );
}
