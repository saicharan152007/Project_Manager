import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  RotateCcw,
  ArrowUpDown,
} from 'lucide-react';
import PackageModal from '../components/PackageModal';
import { CategoryBadge } from '../components/StatusBadge';

export default function PackageManagement({
  packages,
  onCreate,
  onUpdate,
  onDelete,
  onSeed,
}) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState('package_id');
  const [sortDir, setSortDir] = useState('asc');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState(null);
  const [actionError, setActionError] = useState('');
  const [seeding, setSeeding] = useState(false);

  const categories = useMemo(() => {
    const set = new Set(packages.map((p) => p.category || 'General'));
    return ['All', ...Array.from(set).sort()];
  }, [packages]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = packages.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.package_id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.destination.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      let va = a[sortBy];
      let vb = b[sortBy];
      if (sortBy === 'ratio') {
        va = a.priority_score / a.weight;
        vb = b.priority_score / b.weight;
      }
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va;
      }
      return sortDir === 'asc'
        ? String(va).localeCompare(String(vb))
        : String(vb).localeCompare(String(va));
    });
    return list;
  }, [packages, search, categoryFilter, sortBy, sortDir]);

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const handleModalSubmit = async (data, isEditing) => {
    setActionError('');
    if (isEditing) {
      await onUpdate(editingPkg.package_id, data);
    } else {
      await onCreate(data);
    }
  };

  const handleDelete = async (pkg) => {
    if (!window.confirm(`Delete package ${pkg.package_id} (${pkg.name})?`)) {
      return;
    }
    setActionError('');
    try {
      await onDelete(pkg.package_id);
    } catch (err) {
      setActionError(err.message || 'Failed to delete package.');
    }
  };

  const handleResetSeed = async () => {
    if (
      !window.confirm(
        'Replace all current packages with the 14 default sample logistics packages?',
      )
    ) {
      return;
    }
    setSeeding(true);
    setActionError('');
    try {
      await onSeed();
    } catch (err) {
      setActionError(err.message || 'Failed to seed packages.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Package Management</h2>
          <p className="text-xs text-slate-500">
            Showing {filtered.length} of {packages.length} packages stored in MongoDB
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleResetSeed}
            disabled={seeding}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${seeding ? 'animate-spin' : ''}`} />
            Load Sample Data
          </button>
          <button
            onClick={() => {
              setEditingPkg(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Package
          </button>
        </div>
      </div>

      {actionError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {actionError}
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, name, destination, or category..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                {[
                  { key: 'package_id', label: 'Package ID' },
                  { key: 'name', label: 'Name' },
                  { key: 'weight', label: 'Weight (kg)' },
                  { key: 'priority_score', label: 'Priority' },
                  { key: 'ratio', label: 'Ratio (P/W)' },
                  { key: 'destination', label: 'Destination' },
                  { key: 'deadline', label: 'Deadline' },
                  { key: 'category', label: 'Category' },
                ].map((col) => (
                  <th key={col.key} className="whitespace-nowrap px-4 py-3">
                    <button
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      {col.label}
                      <ArrowUpDown className="h-3 w-3 opacity-60" />
                    </button>
                  </th>
                ))}
                <th className="whitespace-nowrap px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    No packages match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((pkg) => (
                  <tr
                    key={pkg.package_id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                      {pkg.package_id}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                      {pkg.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-700">
                      {pkg.weight}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-slate-900">
                      {pkg.priority_score}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-blue-700">
                      {(pkg.priority_score / pkg.weight).toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {pkg.destination}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                      {pkg.deadline}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <CategoryBadge category={pkg.category} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingPkg(pkg);
                            setModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                          title="Edit package"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(pkg)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete package"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PackageModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
        initialData={editingPkg}
      />
    </div>
  );
}
