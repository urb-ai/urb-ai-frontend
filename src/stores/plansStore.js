import { create } from 'zustand';

/*
 * Public plan catalog, cached in-memory for the session. Fetched via the
 * unauthenticated /api/plans endpoint so landing page can use it too.
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const usePlansStore = create((set, get) => ({
  plans: [],                 // array ordered free → pro → business → enterprise
  byCode: {},                // { free: {...}, pro: {...}, ... }
  credit_value_eur: 0.001,
  credits_per_10_eur: 10000,
  loading: false,
  loaded: false,
  error: null,

  ensureLoaded: async () => {
    if (get().loaded || get().loading) return;
    set({ loading: true, error: null });
    try {
      const r = await fetch(`${API_URL}/api/plans`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      const byCode = {};
      for (const p of d.plans || []) byCode[p.code] = p;
      set({
        plans: d.plans || [],
        byCode,
        credit_value_eur: d.credit_value_eur ?? 0.001,
        credits_per_10_eur: d.credits_per_10_eur ?? 10000,
        loading: false,
        loaded: true,
      });
    } catch (err) {
      set({ loading: false, error: err.message || 'Nu pot încărca planurile' });
    }
  },
}));

// Convenient formatter used in multiple places.
export function formatCredits(n) {
  if (n == null) return '—';
  return Number(n).toLocaleString('ro-RO');
}
