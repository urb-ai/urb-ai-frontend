import { useEffect, useState } from 'react';
import { adminGet, adminPost, card, colors, button, input, fmtNum } from './adminShared';

export default function AdminUsers() {
  const [q, setQ] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [adjustUser, setAdjustUser] = useState(null);
  const [adjustCredits, setAdjustCredits] = useState(0);
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustBusy, setAdjustBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const d = await adminGet(`/api/admin/users${q ? `?q=${encodeURIComponent(q)}` : ''}`);
      setUsers(d.users || []);
    } catch (err) {
      alert(err.message);
    } finally { setLoading(false); }
  }
  // Deliberate: initial load only. Subsequent loads happen on Enter / button click.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  async function submitAdjust() {
    if (!adjustUser) return;
    if (!adjustReason.trim()) { alert('Motivul e obligatoriu.'); return; }
    if (!Number.isFinite(Number(adjustCredits)) || Number(adjustCredits) === 0) {
      alert('Introdu un număr diferit de zero.'); return;
    }
    setAdjustBusy(true);
    try {
      const r = await adminPost('/api/admin/credits/adjust', {
        user_id: adjustUser.id,
        credits: Number(adjustCredits),
        reason: adjustReason.trim(),
      });
      if (!r.ok) throw new Error(r.error || 'Eșec');
      // Update local state with new balance
      setUsers((us) => us.map((u) => u.id === adjustUser.id ? { ...u, balance: r.balance_after } : u));
      setAdjustUser(null); setAdjustCredits(0); setAdjustReason('');
    } catch (err) {
      alert(err.message);
    } finally { setAdjustBusy(false); }
  }

  return (
    <div>
      <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 12px' }}>Utilizatori</h2>
      <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <input placeholder="Caută după email…" value={q} onChange={(e) => setQ(e.target.value)}
               onKeyDown={(e) => { if (e.key === 'Enter') load(); }} style={{ ...input, maxWidth: 360 }} />
        <button type="button" onClick={load} style={button()}>Caută</button>
      </div>

      <div style={{ ...card, padding: 0 }}>
        <Row header cells={['Email', 'Plan', 'Sold', 'Lunar', 'Acțiuni']} />
        {loading && <div style={{ padding: 14, color: colors.faint }}>Se încarcă…</div>}
        {!loading && users.length === 0 && (
          <div style={{ padding: 14, color: colors.faint, fontSize: 13 }}>Nicio potrivire.</div>
        )}
        {users.map((u) => (
          <Row key={u.id} cells={[
            <div style={{ fontSize: 13 }}>
              <div>{u.email}</div>
              <div style={{ color: colors.faint, fontFamily: 'monospace', fontSize: 11 }}>{u.id.slice(0, 8)}…</div>
            </div>,
            <span>{u.plan ?? '—'}</span>,
            <span>{fmtNum(u.balance)}</span>,
            <span>{fmtNum(u.monthly_allowance)}</span>,
            <button type="button" onClick={() => { setAdjustUser(u); setAdjustCredits(0); setAdjustReason(''); }} style={button('primary')}>
              Ajustează
            </button>,
          ]} />
        ))}
      </div>

      {adjustUser && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.3)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
        }} onClick={() => !adjustBusy && setAdjustUser(null)}>
          <div style={{ ...card, maxWidth: 480, width: '90%', background: colors.surface }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 10px' }}>
              Ajustare credite · {adjustUser.email}
            </h3>
            <div style={{ fontSize: 12, color: colors.faint, marginBottom: 12 }}>
              Sold curent: <b>{fmtNum(adjustUser.balance)}</b>
            </div>
            <label style={{ fontSize: 12, color: colors.muted }}>Credite (+ grant / − debit)</label>
            <input type="number" value={adjustCredits} onChange={(e) => setAdjustCredits(e.target.value)} style={input} />
            <label style={{ fontSize: 12, color: colors.muted, marginTop: 10, display: 'block' }}>Motiv (obligatoriu, se salvează în ledger)</label>
            <input value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} style={input} placeholder="Ex: compensare incident, promo, etc." />
            <div style={{ display: 'flex', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setAdjustUser(null)} disabled={adjustBusy} style={button()}>Anulează</button>
              <button type="button" onClick={submitAdjust} disabled={adjustBusy} style={button('primary')}>
                {adjustBusy ? '…' : 'Confirmă'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ cells, header }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '2fr 100px 100px 100px 140px',
      gap: 10,
      padding: '10px 12px',
      borderBottom: `1px solid ${colors.border}`,
      alignItems: 'center',
      fontSize: 13,
      background: header ? colors.accentBg : 'transparent',
      fontWeight: header ? 600 : 400,
    }}>
      {cells.map((c, i) => <div key={i}>{c}</div>)}
    </div>
  );
}
