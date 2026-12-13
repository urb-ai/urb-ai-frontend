import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import AdminModels from '../components/admin/AdminModels';
import AdminRouting from '../components/admin/AdminRouting';
import AdminPlans from '../components/admin/AdminPlans';
import AdminSettings from '../components/admin/AdminSettings';
import AdminProfitability from '../components/admin/AdminProfitability';
import AdminUsers from '../components/admin/AdminUsers';

const TABS = [
  { id: 'profitability', label: 'Profitabilitate' },
  { id: 'models',        label: 'Modele' },
  { id: 'routing',       label: 'Rutare' },
  { id: 'plans',         label: 'Planuri' },
  { id: 'settings',      label: 'Setări' },
  { id: 'users',         label: 'Utilizatori' },
];

export default function Admin() {
  const { user, loading } = useAuthStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState(() => (new URLSearchParams(window.location.search).get('tab') || 'profitability'));

  // Client-side gate for a nicer error than a raw 403 — backend validates again.
  const email = (user?.email || '').toLowerCase();
  const allowed = useMemo(() => email === 'office.utdm@gmail.com', [email]);

  useEffect(() => {
    if (!loading && !user) navigate('/login');
  }, [loading, user, navigate]);

  if (loading) return null;
  if (!allowed) {
    return (
      <div style={{ padding: 40, fontFamily: '"DM Sans", system-ui, sans-serif', color: '#1f1e1d' }}>
        <h1 style={{ fontSize: 24, fontWeight: 600 }}>Acces restricționat</h1>
        <p style={{ color: '#57544d' }}>
          Această pagină e disponibilă doar pentru administratori.
        </p>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#faf9f5',
      fontFamily: '"DM Sans", system-ui, sans-serif',
    }}>
      <header style={{
        padding: '18px 24px',
        borderBottom: '1px solid #e3e1d9',
        background: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 600, color: '#1f1e1d', margin: 0 }}>UrbAI · Admin</h1>
          <p style={{ fontSize: 12, color: '#8a877e', margin: '2px 0 0' }}>{email}</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/app')}
          style={{
            padding: '8px 14px',
            borderRadius: 8,
            border: '1px solid #e3e1d9',
            background: '#ffffff',
            color: '#1f1e1d',
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          Înapoi la app
        </button>
      </header>

      <nav style={{
        padding: '10px 24px',
        borderBottom: '1px solid #e3e1d9',
        background: '#ffffff',
        display: 'flex',
        gap: 4,
        overflowX: 'auto',
      }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => { setTab(t.id); window.history.replaceState({}, '', `?tab=${t.id}`); }}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: 'none',
              background: tab === t.id ? '#f0eee6' : 'transparent',
              color: tab === t.id ? '#1f1e1d' : '#57544d',
              fontSize: 13,
              fontWeight: tab === t.id ? 600 : 400,
              cursor: 'pointer',
              fontFamily: 'inherit',
              whiteSpace: 'nowrap',
            }}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main style={{ padding: 24, maxWidth: 1240, margin: '0 auto' }}>
        {tab === 'profitability' && <AdminProfitability />}
        {tab === 'models'        && <AdminModels />}
        {tab === 'routing'       && <AdminRouting />}
        {tab === 'plans'         && <AdminPlans />}
        {tab === 'settings'      && <AdminSettings />}
        {tab === 'users'         && <AdminUsers />}
      </main>
    </div>
  );
}
