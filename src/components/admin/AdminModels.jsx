import { useEffect, useState } from 'react';
import { adminGet, adminPatch, adminPost, card, colors, button, input } from './adminShared';

const CATEGORIES = ['fast','main','deep','long_context','cheap','image','ocr','embedding'];

export default function AdminModels() {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const [error, setError] = useState(null);
  const [edits, setEdits] = useState({}); // { modelId: patch }
  const [savingId, setSavingId] = useState(null);

  async function load() {
    setLoading(true); setError(null);
    try {
      const d = await adminGet('/api/admin/models');
      setModels(d.models || []);
    } catch (err) {
      setError(err.message || 'Eroare');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  function onEdit(id, field, value) {
    setEdits((e) => ({ ...e, [id]: { ...e[id], [field]: value } }));
  }

  async function save(id) {
    const patch = edits[id];
    if (!patch) return;
    setSavingId(id);
    try {
      const d = await adminPatch(`/api/admin/models/${id}`, patch);
      setModels((ms) => ms.map((m) => (m.id === id ? d.model : m)));
      setEdits((e) => { const next = { ...e }; delete next[id]; return next; });
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingId(null);
    }
  }

  async function sync() {
    setSyncing(true); setSyncResult(null);
    try {
      const r = await adminPost('/api/admin/models/sync-prices', {});
      setSyncResult(r);
      await load();
    } catch (err) {
      alert(err.message);
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Modele AI</h2>
        <button type="button" onClick={sync} disabled={syncing} style={button('primary')}>
          {syncing ? 'Sincronizare…' : 'Sincronizează prețurile OR'}
        </button>
      </div>
      {syncResult && (
        <div style={{ ...card, marginBottom: 12, fontSize: 13 }}>
          Verificate <b>{syncResult.checked}</b>, actualizate <b>{syncResult.updated}</b>,
          dezactivate <b>{(syncResult.disabled || []).length}</b>.
        </div>
      )}
      {loading && <div style={{ color: colors.faint }}>Se încarcă…</div>}
      {error && <div style={{ color: colors.warn }}>{error}</div>}

      <div style={{ ...card, padding: 0 }}>
        <Row header cells={[
          'Model', 'Categorie', '$ in/MTok', '$ out/MTok', 'Ctx', 'GDPR', 'Activ', 'Prio', '',
        ]} />
        {models.map((m) => {
          const edit = edits[m.id] || {};
          const get = (k) => (k in edit ? edit[k] : m[k]);
          return (
            <Row key={m.id} cells={[
              <div style={{ fontSize: 12 }}>
                <div style={{ fontWeight: 600 }}>{m.display_name}</div>
                <div style={{ color: colors.faint, fontFamily: 'monospace', fontSize: 11 }}>
                  {m.provider}/{m.model_id}
                </div>
              </div>,
              <select value={get('category')} onChange={(e) => onEdit(m.id, 'category', e.target.value)} style={input}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>,
              <input type="number" step="0.001" value={get('price_in_per_mtok') ?? ''} onChange={(e) => onEdit(m.id, 'price_in_per_mtok', parseFloat(e.target.value))} style={input} />,
              <input type="number" step="0.001" value={get('price_out_per_mtok') ?? ''} onChange={(e) => onEdit(m.id, 'price_out_per_mtok', parseFloat(e.target.value))} style={input} />,
              <input type="number" value={get('context_window') ?? ''} onChange={(e) => onEdit(m.id, 'context_window', parseInt(e.target.value, 10) || null)} style={input} />,
              <input type="checkbox" checked={!!get('gdpr_safe')} onChange={(e) => onEdit(m.id, 'gdpr_safe', e.target.checked)} />,
              <input type="checkbox" checked={!!get('enabled')} onChange={(e) => onEdit(m.id, 'enabled', e.target.checked)} />,
              <input type="number" value={get('priority') ?? ''} onChange={(e) => onEdit(m.id, 'priority', parseInt(e.target.value, 10) || 0)} style={{ ...input, width: 60 }} />,
              <button type="button" disabled={!edits[m.id] || savingId === m.id} onClick={() => save(m.id)} style={button(edits[m.id] ? 'primary' : 'default')}>
                {savingId === m.id ? '…' : 'Salvează'}
              </button>,
            ]} />
          );
        })}
      </div>
    </div>
  );
}

function Row({ cells, header }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 60px 60px 80px 1fr',
      gap: 10,
      padding: '10px 12px',
      borderBottom: `1px solid ${colors.border}`,
      alignItems: 'center',
      fontSize: 13,
      color: colors.text,
      background: header ? colors.accentBg : 'transparent',
      fontWeight: header ? 600 : 400,
    }}>
      {cells.map((c, i) => <div key={i}>{c}</div>)}
    </div>
  );
}
