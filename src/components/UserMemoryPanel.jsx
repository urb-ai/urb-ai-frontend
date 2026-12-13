import { useEffect, useState } from 'react';
import { getAccessToken } from '../api/client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// „Ce știe UrbAI despre tine" — memoria învățată din conversații, vizibilă și editabilă (ca la Claude).
export default function UserMemoryPanel() {
  const [facts, setFacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch(`${API_URL}/api/memory`, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error('load');
        const data = await res.json();
        setFacts(Array.isArray(data.facts) ? data.facts : []);
      } catch {
        setError('Memoria nu a putut fi încărcată.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async (next) => {
    setSaving(true);
    setError('');
    try {
      const token = await getAccessToken();
      const res = await fetch(`${API_URL}/api/memory`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ facts: next }),
      });
      if (!res.ok) throw new Error('save');
      const data = await res.json();
      setFacts(Array.isArray(data.facts) ? data.facts : next);
    } catch {
      setError('Modificarea nu a putut fi salvată.');
    } finally {
      setSaving(false);
    }
  };

  const remove = (i) => save(facts.filter((_, idx) => idx !== i));
  const add = (e) => {
    e.preventDefault();
    const t = draft.trim();
    if (!t) return;
    setDraft('');
    save([...facts, t]);
  };

  return (
    <section style={{
      background: '#ffffff', border: '1px solid #e3e1d9', borderRadius: '12px',
      padding: '18px 20px', marginBottom: '24px',
    }}>
      <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1a1613' }}>
        Ce știe UrbAI despre tine
      </h2>
      <p style={{ margin: '4px 0 14px 0', fontSize: '13px', color: '#8a877e', lineHeight: 1.5 }}>
        UrbAI reține din conversații datele firmei, semnătarii, proiectele și preferințele tale de redactare,
        ca să nu le mai ceri de fiecare dată. Le poți corecta sau șterge oricând.
      </p>

      {loading && <div style={{ fontSize: '14px', color: '#8a877e' }}>Se încarcă…</div>}

      {!loading && facts.length === 0 && (
        <div style={{ fontSize: '14px', color: '#8a877e' }}>
          Încă nimic. Pe măsură ce lucrezi în chat, UrbAI învață automat.
        </div>
      )}

      {!loading && facts.length > 0 && (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {facts.map((f, i) => (
            <li key={`${i}-${f}`} style={{
              display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '8px 10px',
              background: '#faf9f5', borderRadius: '8px', fontSize: '14px', color: '#1f1e1d', lineHeight: 1.5,
            }}>
              <span style={{ flex: 1 }}>{f}</span>
              <button
                type="button"
                aria-label="Șterge"
                title="Șterge"
                disabled={saving}
                onClick={() => remove(i)}
                style={{
                  border: 'none', background: 'transparent', color: '#8a877e', cursor: saving ? 'default' : 'pointer',
                  fontSize: '16px', lineHeight: 1, padding: '2px 4px', borderRadius: '6px', flexShrink: 0,
                }}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      {!loading && (
        <form onSubmit={add} style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Adaugă ceva ce UrbAI trebuie să știe (ex. adresele le semnează administratorul firmei)"
            maxLength={220}
            style={{
              flex: 1, padding: '9px 12px', border: '1px solid #e3e1d9', borderRadius: '8px',
              fontSize: '14px', fontFamily: 'inherit', outline: 'none', background: '#ffffff',
            }}
          />
          <button
            type="submit"
            disabled={saving || !draft.trim()}
            style={{
              padding: '9px 14px', borderRadius: '8px', border: 'none', fontSize: '14px', fontWeight: 500,
              background: draft.trim() ? '#c96442' : '#e3e1d9', color: draft.trim() ? '#ffffff' : '#8a877e',
              cursor: draft.trim() && !saving ? 'pointer' : 'default',
            }}
          >
            Adaugă
          </button>
        </form>
      )}

      {error && <div style={{ marginTop: '10px', fontSize: '13px', color: '#b91c1c' }}>{error}</div>}
    </section>
  );
}
