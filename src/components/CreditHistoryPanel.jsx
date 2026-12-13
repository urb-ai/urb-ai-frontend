import { useEffect, useState } from 'react';
import { apiGet } from '../api/client';
import { useCreditsStore } from '../stores/creditsStore';
import { usePlansStore, formatCredits } from '../stores/plansStore';

/*
 * "Consum" tab panel: monthly filter + list + totals.
 * Mounted from Settings.jsx; styled to match the existing Settings look
 * (same neutral palette, no new design primitives).
 */
export default function CreditHistoryPanel() {
  const { balance, plan, monthly_allowance, refresh } = useCreditsStore();
  const { byCode, ensureLoaded } = usePlansStore();
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState({ items: [], totals: { spent: 0, granted: 0, calls: 0 } });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => { ensureLoaded(); }, [ensureLoaded]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const d = await apiGet(`/api/credits/history?month=${encodeURIComponent(month)}`);
        if (!cancelled) setData(d);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Nu pot încărca istoricul');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [month]);

  const planRow = byCode[plan];
  const denom = plan === 'free'
    ? planRow?.one_time_credits ?? 0
    : monthly_allowance || planRow?.monthly_credits || 0;
  const monthsBack = lastNMonths(6);

  return (
    <div style={{ fontFamily: '"DM Sans", system-ui, sans-serif' }}>
      {/* Summary */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: 12,
        marginBottom: 20,
      }}>
        <SummaryCard label="Sold curent" value={`${formatCredits(balance)}${denom ? ` / ${formatCredits(denom)}` : ''}`} />
        <SummaryCard label="Consumate (lună selectată)" value={formatCredits(data.totals?.spent ?? 0)} />
        <SummaryCard label="Apeluri AI (lună)" value={formatCredits(data.totals?.calls ?? 0)} />
        <SummaryCard label="Plan" value={planRow?.display_name ?? plan} />
      </div>

      {/* Month selector */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <label style={{ fontSize: 13, color: '#57544d' }}>Lună:</label>
        <select
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          style={{
            padding: '6px 10px',
            borderRadius: 8,
            border: '1px solid #e3e1d9',
            background: '#ffffff',
            fontSize: 13,
            fontFamily: 'inherit',
            color: '#1f1e1d',
          }}
        >
          {monthsBack.map((m) => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
        {loading && <span style={{ fontSize: 12, color: '#8a877e' }}>Se încarcă…</span>}
      </div>

      {error && (
        <div style={{ color: '#8b3a1f', marginBottom: 12, fontSize: 13 }}>{error}</div>
      )}

      {/* Items table */}
      <div style={{ border: '1px solid #e3e1d9', borderRadius: 12, overflow: 'hidden', background: '#ffffff' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: '140px 1fr 110px 110px 110px',
          gap: 12,
          padding: '10px 14px',
          borderBottom: '1px solid #e3e1d9',
          background: '#faf9f5',
          fontSize: 12,
          fontWeight: 600,
          color: '#57544d',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
        }}>
          <span>Data</span><span>Model</span><span>Task</span><span>Credite</span><span>Sold</span>
        </div>
        {(data.items || []).length === 0 && !loading && (
          <div style={{ padding: '18px 14px', color: '#8a877e', fontSize: 13, textAlign: 'center' }}>
            Nicio activitate în această lună.
          </div>
        )}
        {(data.items || []).map((row) => (
          <div
            key={row.id}
            style={{
              display: 'grid',
              gridTemplateColumns: '140px 1fr 110px 110px 110px',
              gap: 12,
              padding: '10px 14px',
              borderBottom: '1px solid #f0eee6',
              fontSize: 13,
              color: '#1f1e1d',
            }}
          >
            <span style={{ color: '#57544d' }}>{formatDateTime(row.created_at)}</span>
            <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{row.model_id}</span>
            <span style={{ color: '#57544d' }}>{row.task_type}</span>
            <span style={{ fontWeight: 600, color: row.credits < 0 ? '#8b3a1f' : '#1f5c2e' }}>
              {row.credits > 0 ? '+' : ''}{formatCredits(row.credits)}
            </span>
            <span>{formatCredits(row.balance_after)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SummaryCard({ label, value }) {
  return (
    <div style={{ padding: '12px 14px', border: '1px solid #e3e1d9', borderRadius: 12, background: '#ffffff' }}>
      <div style={{ fontSize: 11, color: '#8a877e', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 17, fontWeight: 600, color: '#1f1e1d' }}>{value}</div>
    </div>
  );
}

function currentMonth() {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
function lastNMonths(n) {
  const out = [];
  const d = new Date();
  for (let i = 0; i < n; i++) {
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    out.push({
      value: `${y}-${String(m).padStart(2, '0')}`,
      label: new Intl.DateTimeFormat('ro-RO', { month: 'long', year: 'numeric' }).format(d),
    });
    d.setUTCMonth(d.getUTCMonth() - 1);
  }
  return out;
}
function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return new Intl.DateTimeFormat('ro-RO', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(d);
}
