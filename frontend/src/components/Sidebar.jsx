import React from 'react';
import {
  LayoutDashboard,
  Package,
  Cpu,
  BarChart3,
  History,
  Truck,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'packages', label: 'Package Management', icon: Package },
  { id: 'optimization', label: 'Optimization', icon: Cpu },
  { id: 'benchmark', label: 'Benchmark Analysis', icon: BarChart3 },
  { id: 'history', label: 'Optimization History', icon: History },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  dbConnected,
  packageCount,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 text-slate-100 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
              <Truck className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-tight text-white">
                SmartPack
              </p>
              <p className="text-[11px] font-medium text-slate-400">
                Selection Manager
              </p>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 space-y-1 px-3 py-5">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Navigation
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'packages' && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      isActive
                        ? 'bg-blue-500/40 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {packageCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* System Status Footer */}
        <div className="border-t border-slate-800 p-4">
          <div className="rounded-lg bg-slate-800/70 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">
                Database Status
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                  dbConnected ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    dbConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                {dbConnected ? 'MongoDB Live' : 'Offline'}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">
              Engine: Python Flask + DP &amp; Greedy
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
