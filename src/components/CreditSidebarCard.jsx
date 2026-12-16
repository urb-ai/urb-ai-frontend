import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreditsStore } from '../stores/creditsStore';
import { usePlansStore, formatCredits } from '../stores/plansStore';

/*
 * Sidebar widget: "37.420 / 50.000 credite" + progress bar + "Cumpără credite".
 * Visual: clean, matches Layout.jsx neutral palette. One job per component.
 */
export default function CreditSidebarCard() {
  const navigate = useNavigate();
  const { balance, last_grant, monthly_allowance, plan, low_balance, loaded, refresh } = useCreditsStore();
  const { byCode, ensureLoaded } = usePlansStore();

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => { ensureLoaded(); }, [ensureLoaded]);

  const planRow = byCode[plan];
  // Maximul barei = soldul acordat ultima dată (ultimul grant din credit_ledger).
  // Fără niciun grant: alocarea lunară a planului, sau creditele unice la 'free'.
  const denom = last_grant > 0
    ? last_grant
    : plan === 'free'
      ? planRow?.one_time_credits ?? 0
      : monthly_allowance || planRow?.monthly_credits || 0;
  const pct = denom > 0 ? Math.min(100, Math.max(0, (balance / denom) * 100)) : 0;

  const barColor = low_balance ? '#c96442' : '#2563eb';

  return (
    <div
      style={{
        padding: '12px 14px',
        border: '1px solid #e3e1d9',
        borderRadius: 12,
        background: '#ffffff',
        fontFamily: '"DM Sans", system-ui, sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 12, color: '#57544d', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {planRow?.display_name ?? plan}
        </span>
        {low_balance && (
          <span style={{ fontSize: 11, color: '#c96442', fontWeight: 600 }}>Sold scăzut</span>
        )}
      </div>

      <div style={{ fontSize: 15, fontWeight: 600, color: '#1f1e1d', marginBottom: 8 }}>
        {formatCredits(balance)}
        {denom > 0 && (
          <span style={{ color: '#8a877e', fontWeight: 400 }}> / {formatCredits(denom)}</span>
        )}
        <span style={{ fontSize: 12, color: '#8a877e', marginLeft: 6, fontWeight: 400 }}>credite</span>
      </div>

      {denom > 0 && (
        <div style={{ height: 6, borderRadius: 3, background: '#f0eee6', overflow: 'hidden', marginBottom: 10 }}>
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              background: barColor,
              transition: 'width 0.4s ease, background 0.2s ease',
            }}
          />
        </div>
      )}

      <button
        type="button"
        onClick={() => navigate('/settings?tab=consum')}
        style={{
          width: '100%',
          padding: '8px 10px',
          borderRadius: 8,
          border: '1px solid #e3e1d9',
          background: '#ffffff',
          color: '#1f1e1d',
          fontSize: 13,
          fontWeight: 500,
          cursor: 'pointer',
          fontFamily: 'inherit',
          transition: 'background 0.15s ease',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = '#faf9f5'; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = '#ffffff'; }}
      >
        {loaded ? 'Cumpără credite' : 'Se încarcă…'}
      </button>
    </div>
  );
}
