import { useEffect, useState } from 'react';
import { adminGet, card, colors, fmtMoney, fmtNum, fmtUsd4 } from './adminShared';

export default function AdminProfitability() {
  const [period, setPeriod] = useState('month');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true); setError(null);
      try {
        const d = await adminGet(`/api/admin/profitability?period=${period}`);
        if (!cancelled) setData(d);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Eroare');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [period]);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0, color: colors.text }}>Profitabilitate</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          {['day', 'month'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: `1px solid ${colors.border}`,
                background: period === p ? colors.accentBg : colors.surface,
                color: colors.text,
                fontSize: 13,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {p === 'day' ? 'Azi' : 'Luna curentă'}
            </button>
          ))}
        </div>
      </div>

      {loading && <div style={{ color: colors.faint }}>Se încarcă…</div>}
      {error && <div style={{ color: colors.warn }}>{error}</div>}
      {data && (
        <>
          {data.low_margin_alert && (
            <div style={{ ...card, borderColor: colors.warn, color: colors.warn, marginBottom: 16 }}>
              Marjă sub pragul {data.min_margin}× — revizuiește prețul creditului sau rutarea.
            </div>
          )}

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 12,
            marginBottom: 20,
          }}>
            <Stat label="Venit"                value={fmtMoney(data.totals.revenue_eur)} />
            <Stat label="Cost real"            value={fmtMoney(data.totals.cost_eur)} />
            <Stat label="Marjă"                value={data.totals.margin != null ? `${data.totals.margin.toFixed(2)}×` : '—'} />
            <Stat label="Credite consumate"    value={fmtNum(data.totals.credits_spent)} />
            <Stat label="Apeluri AI"           value={fmtNum(data.totals.calls)} />
            <Stat label="Utilizatori activi"   value={fmtNum(data.totals.active_users)} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Table
              title="Top modele după cost real"
              rows={data.top_models}
              columns={[
                { key: 'model_id',   label: 'Model', render: (r) => <code style={{ fontSize: 12 }}>{r.model_id}</code> },
                { key: 'calls',      label: 'Apeluri',  render: (r) => fmtNum(r.calls) },
                { key: 'cost_usd',   label: 'Cost $',   render: (r) => fmtUsd4(r.cost_usd) },
                { key: 'revenue_eur',label: 'Venit €',  render: (r) => fmtMoney(r.revenue_eur) },
              ]}
            />
            <Table
              title="Top utilizatori după cost"
              rows={data.top_users}
              columns={[
                { key: 'user_id',    label: 'User', render: (r) => <code style={{ fontSize: 11 }}>{String(r.user_id).slice(0, 8)}…</code> },
                { key: 'calls',      label: 'Apeluri', render: (r) => fmtNum(r.calls) },
                { key: 'credits',    label: 'Credite', render: (r) => fmtNum(r.credits) },
                { key: 'cost_usd',   label: 'Cost $',   render: (r) => fmtUsd4(r.cost_usd) },
              ]}
            />
          </div>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div style={card}>
      <div style={{ fontSize: 11, color: colors.faint, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 600, color: colors.text }}>{value}</div>
    </div>
  );
}

function Table({ title, rows, columns }) {
  return (
    <div style={card}>
      <h3 style={{ fontSize: 13, fontWeight: 600, margin: '0 0 12px', color: colors.text }}>{title}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: columns.map(() => '1fr').join(' '), gap: 8, fontSize: 12, color: colors.faint, marginBottom: 6 }}>
        {columns.map((c) => <div key={c.key}>{c.label}</div>)}
      </div>
      {(rows || []).length === 0 && (
        <div style={{ color: colors.faint, fontSize: 13, padding: '12px 0' }}>Nicio activitate în această perioadă.</div>
      )}
      {(rows || []).map((r, i) => (
        <div
          key={i}
          style={{ display: 'grid', gridTemplateColumns: columns.map(() => '1fr').join(' '), gap: 8, fontSize: 13, color: colors.text, padding: '6px 0', borderTop: `1px solid ${colors.border}` }}
        >
          {columns.map((c) => <div key={c.key}>{c.render(r)}</div>)}
        </div>
      ))}
    </div>
  );
}
