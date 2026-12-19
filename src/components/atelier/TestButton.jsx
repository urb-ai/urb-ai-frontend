import { useEffect, useRef, useState } from 'react';
import { atelierTest } from '../../lib/apiBase';
import { testTheme } from './api';

/** Temporar, numai în Vercel Preview: pornește tema de acceptanță direct în motor. Apare doar dacă backendul de test acceptă contul. */
export default function TestButton({ disabled, onStart }) {
  const [theme, setTheme] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const start = useRef(onStart);
  useEffect(() => { start.current = onStart; }, [onStart]);

  useEffect(() => {
    if (!atelierTest) return undefined;
    const ctrl = new AbortController();
    testTheme(ctrl.signal).then((t) => {
      if (ctrl.signal.aborted) return;
      setTheme(t);
      setError('');
      if (sessionStorage.getItem('urbai-atelier-test')) {
        sessionStorage.removeItem('urbai-atelier-test');
        start.current(t);
      }
    }).catch((e) => { if (!ctrl.signal.aborted && e.status !== 403) setError(e.message); });
    return () => ctrl.abort();
  }, [attempt]);

  if (!theme && !error) return null;
  return (
    <div style={{ textAlign: 'center', fontFamily: '"DM Sans", system-ui, sans-serif', fontSize: 13, color: '#6b675e' }}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => (theme ? onStart(theme) : setAttempt(attempt + 1))}
        style={{ background: '#146a60', color: '#fff', border: 0, borderRadius: 10, padding: '11px 18px', font: 'inherit', fontSize: 15, fontWeight: 600, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.6 : 1 }}
      >
        {theme ? 'Testează atelierul de arhitectură' : 'Reîncearcă legătura cu motorul'}
      </button>
      <p style={{ margin: '8px 0 0' }}>{error || 'Casă P+1, 10 × 9 m. Motorul real, fără AI și fără credite.'}</p>
    </div>
  );
}
