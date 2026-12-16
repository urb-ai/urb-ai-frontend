import { create } from 'zustand';
import { apiGet } from '../api/client';

/*
 * Server-backed credit balance store.
 *
 *   state.balance            — int
 *   state.last_grant         — int | null (soldul acordat ultima dată, din ultimul grant)
 *   state.monthly_allowance  — int
 *   state.plan               — 'free' | 'pro' | 'business' | 'enterprise'
 *   state.low_balance        — bool (server-reported)
 *   state.loading / error    — fetch state
 *
 * Actions:
 *   refresh()                — GET /api/credits/balance
 *   applyChargeDelta({ credits_used, balance })
 *                            — called by chat stream handlers so the sidebar
 *                              updates immediately after every AI reply,
 *                              without an extra round-trip.
 */

export const useCreditsStore = create((set, get) => ({
  balance: 0,
  last_grant: null,
  monthly_allowance: 0,
  plan: 'free',
  period_start: null,
  low_balance: false,
  loading: false,
  loaded: false,
  error: null,

  refresh: async () => {
    if (get().loading) return;
    set({ loading: true, error: null });
    try {
      const data = await apiGet('/api/credits/balance');
      set({
        balance: data.balance ?? 0,
        last_grant: data.last_grant ?? null,
        monthly_allowance: data.monthly_allowance ?? 0,
        plan: data.plan ?? 'free',
        period_start: data.period_start ?? null,
        low_balance: !!data.low_balance,
        loading: false,
        loaded: true,
        error: null,
      });
    } catch (err) {
      set({ loading: false, error: err.message || 'Eroare la citirea soldului' });
    }
  },

  // Called after a stream's `done` event — authoritative balance from the server.
  applyChargeDelta: ({ credits_used, balance }) => {
    if (typeof balance === 'number') {
      set((state) => {
        const monthly = state.monthly_allowance || 1;
        const low = balance <= Math.max(1, Math.floor((monthly * 10) / 100));
        return { balance, low_balance: low };
      });
    } else if (typeof credits_used === 'number' && credits_used > 0) {
      set((state) => ({ balance: Math.max(0, state.balance - credits_used) }));
    }
  },

  reset: () => set({
    balance: 0, last_grant: null, monthly_allowance: 0, plan: 'free', period_start: null,
    low_balance: false, loading: false, loaded: false, error: null,
  }),
}));
