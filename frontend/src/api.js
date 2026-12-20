const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data.error || data.details || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),

  // Settings
  getSettings: () => request('/settings'),
  updateSettings: (capacity) =>
    request('/settings', {
      method: 'PUT',
      body: JSON.stringify({ capacity }),
    }),

  // Packages CRUD
  getPackages: () => request('/packages'),
  createPackage: (pkg) =>
    request('/packages', {
      method: 'POST',
      body: JSON.stringify(pkg),
    }),
  updatePackage: (packageId, pkg) =>
    request(`/packages/${encodeURIComponent(packageId)}`, {
      method: 'PUT',
      body: JSON.stringify(pkg),
    }),
  deletePackage: (packageId) =>
    request(`/packages/${encodeURIComponent(packageId)}`, {
      method: 'DELETE',
    }),
  seedPackages: () =>
    request('/packages/seed', {
      method: 'POST',
    }),

  // Optimization & Benchmarking
  runDP: (capacity) =>
    request('/optimize/dp', {
      method: 'POST',
      body: JSON.stringify({ capacity }),
    }),
  runGreedy: (capacity) =>
    request('/optimize/greedy', {
      method: 'POST',
      body: JSON.stringify({ capacity }),
    }),
  runComparison: ({ capacity, warmup_runs = 3, measured_runs = 10 }) =>
    request('/compare', {
      method: 'POST',
      body: JSON.stringify({ capacity, warmup_runs, measured_runs }),
    }),

  // History
  getHistory: (limit = 50) => request(`/history?limit=${limit}`),
  deleteHistoryItem: (id) =>
    request(`/history/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  clearHistory: () =>
    request('/history', {
      method: 'DELETE',
    }),
};
