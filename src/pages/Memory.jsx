import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAccessToken } from '../api/client';
import UserMemoryPanel from '../components/UserMemoryPanel';

export default function Memory() {
  const navigate = useNavigate();
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    loadSources();
  }, []);

  const loadSources = async () => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
      const token = await getAccessToken();

      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch(`${API_URL}/api/user/rag-personal-sources`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to load sources');

      const data = await response.json();
      setSources(data.sources || []);
    } catch (err) {
      console.error('Load error:', err);
      setError('Eroare la încărcarea surselor');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (sourceId, sourceName) => {
    if (!confirm(`Ești sigur că vrei să ștergi "${sourceName}" și toate fragmentele ei?`)) {
      return;
    }

    try {
      setDeleting(sourceId);
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
      const token = await getAccessToken();

      const response = await fetch(`${API_URL}/api/user/rag-personal-sources/${sourceId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to delete source');

      setSources(prev => prev.filter(s => s.id !== sourceId));
    } catch (err) {
      console.error('Delete error:', err);
      setError('Eroare la ștergerea sursei');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#faf9f5',
      fontFamily: '"DM Sans", system-ui, sans-serif',
    }}>
      {/* Header */}
      <div style={{
        padding: '20px 24px',
        borderBottom: '1px solid #e3e1d9',
        backgroundColor: '#ffffff',
      }}>
        <h1 style={{
          margin: 0,
          fontSize: '24px',
          fontWeight: '600',
          color: '#1a1613',
        }}>
          Memoria mea
        </h1>
        <p style={{
          margin: '4px 0 0 0',
          fontSize: '14px',
          color: '#8a877e',
        }}>
          Documentele și notele pe care le-ai învățat
        </p>
      </div>

      {/* Content */}
      <div style={{ flex: 1, padding: '20px 24px', overflowY: 'auto' }}>
<UserMemoryPanel />
        {loading && (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: '#8a877e' }}>
            Se încarcă...
          </div>
        )}

        {error && (
          <div style={{
            backgroundColor: '#ffebee',
            border: '1px solid #ef5350',
            color: '#c62828',
            padding: '12px 14px',
            borderRadius: '6px',
            marginBottom: '16px',
          }}>
            {error}
          </div>
        )}

        {!loading && sources.length === 0 && (
          <div style={{
            textAlign: 'center',
            padding: '40px 20px',
            backgroundColor: '#f5f5f0',
            borderRadius: '8px',
            color: '#8a877e',
          }}>
            <div style={{ fontSize: '16px', fontWeight: '500', marginBottom: '8px' }}>
              Nicio sursă încă
            </div>
            <div style={{ fontSize: '14px' }}>
              Merge la chat și click pe "Învață" pentru a adăuga documente
            </div>
          </div>
        )}

        {!loading && sources.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {sources.map((source) => (
              <div
                key={source.id}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e3e1d9',
                  borderRadius: '8px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '8px',
                  }}>
                    <span style={{
                      fontSize: '12px',
                      backgroundColor: source.tip === 'fisier' ? '#e3f2fd' : '#f3e5f5',
                      color: source.tip === 'fisier' ? '#1976d2' : '#7b1fa2',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontWeight: '500',
                      textTransform: 'uppercase',
                    }}>
                      {source.tip === 'fisier' ? 'Fișier' : 'Notă'}
                    </span>
                  </div>

                  <h3 style={{
                    margin: '0 0 8px 0',
                    fontSize: '15px',
                    fontWeight: '600',
                    color: '#1a1613',
                  }}>
                    {source.nume}
                  </h3>

                  <p style={{
                    margin: '0 0 8px 0',
                    fontSize: '13px',
                    color: '#8a877e',
                  }}>
                    {source.nr_bucati} fragmente
                  </p>

                  <p style={{
                    margin: 0,
                    fontSize: '12px',
                    color: '#b0a898',
                  }}>
                    {new Date(source.created_at).toLocaleDateString('ro-RO')}
                  </p>
                </div>

                <button
                  onClick={() => handleDelete(source.id, source.nume)}
                  disabled={deleting === source.id}
                  style={{
                    marginTop: '12px',
                    padding: '8px 12px',
                    backgroundColor: '#ffebee',
                    border: '1px solid #ef5350',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: '500',
                    color: '#c62828',
                    cursor: deleting === source.id ? 'not-allowed' : 'pointer',
                    opacity: deleting === source.id ? 0.6 : 1,
                  }}
                >
                  {deleting === source.id ? '⏳ Se șterge...' : 'Șterge'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
