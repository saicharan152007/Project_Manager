import React, { useEffect, useState } from 'react';
import { Truck, Check, Loader2 } from 'lucide-react';

export default function CapacityControl({ capacity, onSave }) {
  const [value, setValue] = useState(String(capacity));
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setValue(String(capacity));
  }, [capacity]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const num = Number(value);
    if (!Number.isInteger(num) || num <= 0) {
      setError('Enter a positive integer');
      return;
    }
    if (num > 100000) {
      setError('Max 100,000 kg');
      return;
    }
    setSaving(true);
    try {
      await onSave(num);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 1800);
    } catch (err) {
      setError(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
        <Truck className="h-4 w-4 text-slate-500" />
        <span className="hidden text-xs font-medium text-slate-600 sm:inline">
          Vehicle Capacity:
        </span>
        <input
          type="number"
          min="1"
          max="100000"
          step="1"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError('');
          }}
          className="w-20 rounded border border-slate-200 bg-white px-2 py-0.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          aria-label="Vehicle carrying capacity in kg"
        />
        <span className="text-xs font-medium text-slate-500">kg</span>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
      >
        {saving ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : savedFlash ? (
          <Check className="h-3.5 w-3.5 text-emerald-400" />
        ) : null}
        {savedFlash ? 'Saved' : 'Update'}
      </button>

      {error && (
        <span className="text-xs font-medium text-rose-600">{error}</span>
      )}
    </form>
  );
}
