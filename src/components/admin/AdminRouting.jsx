import { useEffect, useMemo, useState } from 'react';
import { adminGet, adminPatch, card, colors, button, input } from './adminShared';

const TASK_TYPES = ['simple','chat','legal','long_doc','drafting','ocr','image','embedding'];
const PLANS      = ['free','pro','business','enterprise'];

export default function AdminRouting() {
  const [rules, setRules] = useState([]);
  const [models, setModels] = useState([]);
  const [edits, setEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [r, m] = await Promise.all([
          adminGet('/api/admin/routing'),
          adminGet('/api/admin/models'),
        ]);
        setRules(r.rules || []);
        setModels(m.models || []);
      } finally { setLoading(false); }
    })();
  }, []);

  const modelOptions = useMemo(() =>
    models.map((m) => ({ id: m.id, label: `${m.display_name} (${m.model_id})` })),
    [models]);

  // Build 2D index: task_type → plan → rule
  const grid = useMemo(() => {
    const idx = {};
    for (const r of rules) {
      idx[r.task_type] = idx[r.task_type] || {};
      idx[r.task_type][r.plan] = r;
    }
    return idx;
  }, [rules]);

  function onEdit(id, field, value) {
    setEdits((e) => ({ ...e, [id]: { ...e[id], [field]: value } }));
  }

  async function save(id) {
    setSavingId(id);
    try {
      const d = await adminPatch(`/api/admin/routing/${id}`, edits[id]);
      setRules((rs) => rs.map((r) => (r.id === id ? d.rule : r)));
      setEdits((e) => { const next = { ...e }; delete next[id]; return next; });
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingId(null);
    }
  }

  if (loading) return <div style={{ color: colors.faint }}>Se încarcă…</div>;

  return (
    <div>
      <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 16px' }}>Rutare</h2>
      <p style={{ color: colors.faint, fontSize: 13, marginBottom: 16 }}>
        Fiecare celulă = modelul principal pentru combinația task × plan. Fallback-urile se editează sub tabel.
      </p>

      <div style={{ ...card, padding: 0, overflowX: 'auto' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: `140px repeat(${PLANS.length}, 1fr)`,
          gap: 1,
          background: colors.border,
        }}>
          <HeadCell>Task \ Plan</HeadCell>
          {PLANS.map((p) => <HeadCell key={p}>{p}</HeadCell>)}

          {TASK_TYPES.map((tt) => (
            <>
              <HeadCell key={`h-${tt}`}>{tt}</HeadCell>
              {PLANS.map((p) => {
                const r = grid[tt]?.[p];
                if (!r) return <Cell key={`${tt}-${p}`}><em style={{ color: colors.faint }}>—</em></Cell>;
                const value = edits[r.id]?.primary_model_id ?? r.primary_model_id;
                return (
                  <Cell key={`${tt}-${p}`}>
                    <select
                      value={value}
                      onChange={(e) => onEdit(r.id, 'primary_model_id', e.target.value)}
                      style={input}
                    >
                      {modelOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                    </select>
                  </Cell>
                );
              })}
            </>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 20 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 8px' }}>Detalii + fallback</h3>
        {rules.map((r) => {
          const e = edits[r.id] || {};
          const mt = (e.max_output_tokens ?? r.max_output_tokens);
          const tb = (e.thinking_budget ?? r.thinking_budget);
          const fb = (e.fallback_model_ids ?? r.fallback_model_ids) || [];
          return (
            <div key={r.id} style={{ ...card, marginBottom: 10 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
                <b style={{ minWidth: 220 }}>{r.task_type} · {r.plan}</b>
                <label style={{ fontSize: 12, color: colors.muted }}>max_tokens:</label>
                <input type="number" value={mt ?? ''} onChange={(ev) => onEdit(r.id, 'max_output_tokens', parseInt(ev.target.value, 10) || 0)} style={{ ...input, width: 100 }} />
                <label style={{ fontSize: 12, color: colors.muted, marginLeft: 12 }}>thinking_budget:</label>
                <input type="number" value={tb ?? ''} onChange={(ev) => onEdit(r.id, 'thinking_budget', ev.target.value === '' ? null : parseInt(ev.target.value, 10))} style={{ ...input, width: 100 }} />
                <button type="button" onClick={() => save(r.id)} disabled={!edits[r.id] || savingId === r.id} style={{ ...button(edits[r.id] ? 'primary' : 'default'), marginLeft: 'auto' }}>
                  {savingId === r.id ? '…' : 'Salvează'}
                </button>
              </div>
              <div>
                <div style={{ fontSize: 12, color: colors.muted, marginBottom: 6 }}>Fallback (în ordine):</div>
                {fb.length === 0 && <div style={{ color: colors.faint, fontSize: 12 }}>— fără fallback —</div>}
                {fb.map((id, idx) => {
                  return (
                    <div key={`${id}-${idx}`} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontSize: 12, fontFamily: 'monospace' }}>{idx + 1}.</span>
                      <select value={id} onChange={(ev) => {
                        const next = [...fb]; next[idx] = ev.target.value; onEdit(r.id, 'fallback_model_ids', next);
                      }} style={{ ...input, flex: 1 }}>
                        {modelOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                      </select>
                      <button type="button" onClick={() => {
                        const next = fb.filter((_, i) => i !== idx); onEdit(r.id, 'fallback_model_ids', next);
                      }} style={button('ghost')}>×</button>
                    </div>
                  );
                })}
                <button type="button" onClick={() => {
                  const next = [...fb, modelOptions[0]?.id]; onEdit(r.id, 'fallback_model_ids', next);
                }} style={button('ghost')}>+ adaugă fallback</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HeadCell({ children }) {
  return <div style={{ background: colors.accentBg, padding: '10px 12px', fontWeight: 600, fontSize: 12 }}>{children}</div>;
}
function Cell({ children }) {
  return <div style={{ background: colors.surface, padding: 8 }}>{children}</div>;
}
