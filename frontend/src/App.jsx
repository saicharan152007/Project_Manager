import React, { useCallback, useEffect, useState } from 'react';
import { Menu, AlertTriangle, Loader2 } from 'lucide-react';
import { api } from './api';
import Sidebar from './components/Sidebar';
import CapacityControl from './components/CapacityControl';
import Dashboard from './pages/Dashboard';
import PackageManagement from './pages/PackageManagement';
import Optimization from './pages/Optimization';
import BenchmarkAnalysis from './pages/BenchmarkAnalysis';
import OptimizationHistory from './pages/OptimizationHistory';

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  packages: 'Package Management',
  optimization: 'Optimization',
  benchmark: 'Benchmark Analysis',
  history: 'Optimization History',
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [packages, setPackages] = useState([]);
  const [capacity, setCapacity] = useState(100);
  const [history, setHistory] = useState([]);
  const [lastBenchmark, setLastBenchmark] = useState(null);
  const [dbConnected, setDbConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [globalError, setGlobalError] = useState('');

  const loadAll = useCallback(async () => {
    setGlobalError('');
    try {
      const [health, settings, pkgs, hist] = await Promise.all([
        api.getHealth().catch(() => ({ status: 'offline' })),
        api.getSettings(),
        api.getPackages(),
        api.getHistory(50),
      ]);
      setDbConnected(health.status === 'ok');
      setCapacity(settings.capacity ?? 100);
      setPackages(pkgs);
      setHistory(hist);

      const latestComp = hist.find(
        (h) => h.type === 'comparison' && h.benchmark,
      );
      if (latestComp) {
        setLastBenchmark(latestComp.benchmark);
      }
    } catch (err) {
      setDbConnected(false);
      setGlobalError(
        err.message ||
          'Unable to connect to the Flask backend or MongoDB. Ensure both servers are running.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveCapacity = async (newCapacity) => {
    const res = await api.updateSettings(newCapacity);
    setCapacity(res.capacity);
  };

  const handleCreatePackage = async (pkg) => {
    const created = await api.createPackage(pkg);
    setPackages((prev) =>
      [...prev, created].sort((a, b) =>
        a.package_id.localeCompare(b.package_id),
      ),
    );
  };

  const handleUpdatePackage = async (packageId, pkg) => {
    const updated = await api.updatePackage(packageId, pkg);
    setPackages((prev) =>
      prev.map((p) => (p.package_id === packageId ? updated : p)),
    );
  };

  const handleDeletePackage = async (packageId) => {
    await api.deletePackage(packageId);
    setPackages((prev) => prev.filter((p) => p.package_id !== packageId));
  };

  const handleSeedPackages = async () => {
    const res = await api.seedPackages();
    setPackages(res.packages);
  };

  const refreshHistory = async () => {
    const hist = await api.getHistory(50);
    setHistory(hist);
  };

  const handleRunDP = async (cap) => {
    const res = await api.runDP(cap);
    await refreshHistory();
    return res;
  };

  const handleRunGreedy = async (cap) => {
    const res = await api.runGreedy(cap);
    await refreshHistory();
    return res;
  };

  const handleRunBenchmark = async (params) => {
    const res = await api.runComparison(params);
    setLastBenchmark(res);
    await refreshHistory();
    return res;
  };

  const handleDeleteHistoryItem = async (id) => {
    await api.deleteHistoryItem(id);
    setHistory((prev) => prev.filter((h) => h.id !== id));
  };

  const handleClearHistory = async () => {
    await api.clearHistory();
    setHistory([]);
    setLastBenchmark(null);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        dbConnected={dbConnected}
        packageCount={packages.length}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                {PAGE_TITLES[activeTab]}
              </h1>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Smart Package Selection Manager
              </p>
            </div>
          </div>

          <CapacityControl capacity={capacity} onSave={handleSaveCapacity} />
        </header>

        {/* Main Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {globalError && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>{globalError}</span>
              </div>
              <button
                onClick={loadAll}
                className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-700"
              >
                Retry Connection
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex h-80 flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <p className="text-sm font-medium">
                Loading Smart Package Selection Manager...
              </p>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <Dashboard
                  packages={packages}
                  capacity={capacity}
                  history={history}
                  lastBenchmark={lastBenchmark}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'packages' && (
                <PackageManagement
                  packages={packages}
                  onCreate={handleCreatePackage}
                  onUpdate={handleUpdatePackage}
                  onDelete={handleDeletePackage}
                  onSeed={handleSeedPackages}
                />
              )}

              {activeTab === 'optimization' && (
                <Optimization
                  packages={packages}
                  capacity={capacity}
                  onRunDP={handleRunDP}
                  onRunGreedy={handleRunGreedy}
                />
              )}

              {activeTab === 'benchmark' && (
                <BenchmarkAnalysis
                  packages={packages}
                  capacity={capacity}
                  benchmark={lastBenchmark}
                  onRunBenchmark={handleRunBenchmark}
                />
              )}

              {activeTab === 'history' && (
                <OptimizationHistory
                  history={history}
                  onRefresh={refreshHistory}
                  onDeleteItem={handleDeleteHistoryItem}
                  onClearAll={handleClearHistory}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
