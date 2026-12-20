import React, { useEffect, useState } from 'react';
import { X, Loader2 } from 'lucide-react';

const CATEGORIES = [
  'Medical',
  'Electronics',
  'Industrial',
  'Perishable',
  'Documents',
  'Retail',
  'General',
];

const EMPTY_FORM = {
  package_id: '',
  name: '',
  weight: '',
  priority_score: '',
  destination: '',
  deadline: '',
  category: 'General',
};

export default function PackageModal({ open, onClose, onSubmit, initialData }) {
  const isEditing = Boolean(initialData);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialData) {
        setForm({
          package_id: initialData.package_id || '',
          name: initialData.name || '',
          weight: String(initialData.weight ?? ''),
          priority_score: String(initialData.priority_score ?? ''),
          destination: initialData.destination || '',
          deadline: initialData.deadline || '',
          category: initialData.category || 'General',
        });
      } else {
        setForm({
          ...EMPTY_FORM,
          deadline: new Date().toISOString().split('T')[0],
        });
      }
      setError('');
    }
  }, [open, initialData]);

  if (!open) return null;

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const pkgId = form.package_id.trim();
    const name = form.name.trim();
    const weight = Number(form.weight);
    const priority = Number(form.priority_score);
    const destination = form.destination.trim();
    const deadline = form.deadline.trim();

    if (!isEditing && !pkgId) {
      return setError('Package ID is required (e.g., PKG-115).');
    }
    if (!name) return setError('Package name is required.');
    if (!Number.isInteger(weight) || weight <= 0) {
      return setError('Weight must be a positive integer (kg).');
    }
    if (Number.isNaN(priority) || priority < 0) {
      return setError('Priority score must be 0 or greater.');
    }
    if (!destination) return setError('Destination is required.');
    if (!deadline) return setError('Deadline date is required.');

    setSubmitting(true);
    try {
      await onSubmit(
        {
          package_id: pkgId,
          name,
          weight,
          priority_score: priority,
          destination,
          deadline,
          category: form.category,
        },
        isEditing,
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save package.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-lg font-bold text-slate-900">
            {isEditing ? `Edit Package (${initialData.package_id})` : 'Add New Package'}
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Package ID *
              </label>
              <input
                type="text"
                value={form.package_id}
                onChange={handleChange('package_id')}
                disabled={isEditing}
                placeholder="PKG-115"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Category *
              </label>
              <select
                value={form.category}
                onChange={handleChange('category')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Package Name *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={handleChange('name')}
              placeholder="Emergency Blood Plasma"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Weight (kg, integer) *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.weight}
                onChange={handleChange('weight')}
                placeholder="15"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Priority Score *
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.priority_score}
                onChange={handleChange('priority_score')}
                placeholder="90"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Destination *
              </label>
              <input
                type="text"
                value={form.destination}
                onChange={handleChange('destination')}
                placeholder="Central Hospital"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Deadline *
              </label>
              <input
                type="date"
                value={form.deadline}
                onChange={handleChange('deadline')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save Changes' : 'Add Package'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
