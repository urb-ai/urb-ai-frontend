import { useEffect, useState } from 'react';
import { adminGet, adminPatch, card, colors, button, input } from './adminShared';

const CATEGORIES = ['fast','main','deep','long_context','cheap','image','ocr','embedding'];

export default function AdminPlans() {
  const [plans, setPlans] = useState([]);
  const [edits, setEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingCode, setSavingCode] = useState(null);

  useEffect(() => { (async () => {
    try {
      const d = await adminGet('/api/admin/plans');
      setPlans(d.plans || []);
    } finally { setLoading(false); }
  })(); }, []);

  function onEdit(code, field, value) {
    setEdits((e) => ({ ...e, [code]: { ...e[code], [field]: value } }));
  }

  async function save(code) {
    setSavingCode(code);
    try {
      const d = await adminPatch(`/api/admin/plans/${code}`, edits[code]);
      setPlans((ps) => ps.map((p) => (p.code === code ? d.plan : p)));
      setEdits((e) => { const n = { ...e }; delete n[code]; return n; });
    } catch (err) {
      alert(err.message);
    } finally { setSavingCode(null); }
  }

  if (loading) return <div style={{ color: colors.faint }}>Se încarcă…</div>;

  return (
    <div>
      <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 16px' }}>Planuri</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
        {plans.map((p) => {
          const e = edits[p.code] || {};
          const get = (k) => (k in e ? e[k] : p[k]);
          const cats = get('allowed_categories') || [];
          return (
            <div key={p.code} style={card}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>
                {p.display_name} <span style={{ color: colors.faint, fontWeight: 400, fontSize: 12 }}>({p.code})</span>
              </div>
              <Field label="Display name">
                <input value={get('display_name') ?? ''} onChange={(ev) => onEdit(p.code, 'display_name', ev.target.value)} style={input} />
              </Field>
              <Field label="Preț EUR / lună">
                <input type="number" step="1" value={get('price_eur_monthly') ?? 0} onChange={(ev) => onEdit(p.code, 'price_eur_monthly', parseFloat(ev.target.value) || 0)} style={input} />
              </Field>
              <Field label="Credite lunare">
                <input type="number" value={get('monthly_credits') ?? 0} onChange={(ev) => onEdit(p.code, 'monthly_credits', parseInt(ev.target.value, 10) || 0)} style={input} />
              </Field>
              <Field label="Credite one-time">
                <input type="number" value={get('one_time_credits') ?? 0} onChange={(ev) => onEdit(p.code, 'one_time_credits', parseInt(ev.target.value, 10) || 0)} style={input} />
              </Field>
              <Field label="Activ">
                <input type="checkbox" checked={!!get('enabled')} onChange={(ev) => onEdit(p.code, 'enabled', ev.target.checked)} />
              </Field>
              <Field label="Categorii permise">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {CATEGORIES.map((c) => (
                    <label key={c} style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <input
                        type="checkbox"
                        checked={cats.includes(c)}
                        onChange={(ev) => {
                          const next = ev.target.checked ? [...cats, c] : cats.filter((x) => x !== c);
                          onEdit(p.code, 'allowed_categories', next);
                        }}
                      />
                      {c}
                    </label>
                  ))}
                </div>
              </Field>
              <button type="button" onClick={() => save(p.code)} disabled={!edits[p.code] || savingCode === p.code}
                      style={{ ...button(edits[p.code] ? 'primary' : 'default'), marginTop: 10, width: '100%' }}>
                {savingCode === p.code ? '…' : 'Salvează'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ fontSize: 11, color: colors.faint, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 3 }}>{label}</div>
      {children}
    </div>
  );
}
