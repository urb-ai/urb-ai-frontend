import { useEffect, useState } from 'react';
import { adminGet, adminPut, card, colors, button, input } from './adminShared';

export default function AdminSettings() {
  const [rows, setRows] = useState([]);
  const [edits, setEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState(null);

  useEffect(() => { (async () => {
    try {
      const d = await adminGet('/api/admin/settings');
      setRows((d.settings || []).sort((a, b) => a.key.localeCompare(b.key)));
    } finally { setLoading(false); }
  })(); }, []);

  function onEdit(key, raw) {
    setEdits((e) => ({ ...e, [key]: raw }));
  }

  async function save(key) {
    setSavingKey(key);
    try {
      // Parse: numbers → number, arrays/objects as JSON, else string.
      const raw = edits[key];
      let value;
      try { value = JSON.parse(raw); } catch { value = raw; }
      const d = await adminPut(`/api/admin/settings/${encodeURIComponent(key)}`, { value });
      setRows((rs) => rs.map((r) => (r.key === key ? d.setting : r)));
      setEdits((e) => { const n = { ...e }; delete n[key]; return n; });
    } catch (err) {
      alert(err.message);
    } finally { setSavingKey(null); }
  }

  if (loading) return <div style={{ color: colors.faint }}>Se încarcă…</div>;

  return (
    <div>
      <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 8px' }}>Setări aplicație</h2>
      <p style={{ color: colors.faint, fontSize: 13, marginBottom: 16 }}>
        Valorile se salvează ca JSON. Numere, array-uri și obiecte sunt acceptate.
      </p>
      {rows.map((r) => {
        const value = r.key in edits ? edits[r.key] : JSON.stringify(r.value);
        return (
          <div key={r.key} style={{ ...card, marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <b style={{ minWidth: 220, fontFamily: 'monospace', fontSize: 13 }}>{r.key}</b>
              <input value={value} onChange={(ev) => onEdit(r.key, ev.target.value)} style={{ ...input, flex: 1 }} />
              <button type="button" onClick={() => save(r.key)} disabled={!(r.key in edits) || savingKey === r.key}
                      style={button((r.key in edits) ? 'primary' : 'default')}>
                {savingKey === r.key ? '…' : 'Salvează'}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
