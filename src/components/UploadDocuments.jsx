import { useState, useRef } from 'react';
import { getAccessToken } from '../api/client';

export default function UploadDocuments({ onClose }) {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const ALLOWED_TYPES = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/html',
  ];

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []).filter(f =>
      ALLOWED_TYPES.includes(f.type)
    );

    if (selected.length === 0) {
      setError('Format nesuportat. Acceptă PDF, DOCX, TXT, HTML');
      return;
    }

    setFiles(selected);
    setError('');
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    handleFileSelect({ target: { files: e.dataTransfer.files } });
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      setError('Selectează cel puțin un fișier');
      return;
    }

    setUploading(true);
    setMessage('');
    setError('');

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
    const token = await getAccessToken();

    let totalChunks = 0;
    let failedCount = 0;

    for (const file of files) {
      try {
        setProgress(prev => ({ ...prev, [file.name]: 'Încârcând...' }));

        const formData = new FormData();
        formData.append('file', file);
        formData.append('nom', file.name.replace(/\.[^/.]+$/, '')); // Remove extension

        const response = await fetch(`${API_URL}/api/admin/rag/upload-personal`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: formData,
        });

        if (!response.ok) {
          const errorData = await response.json();
          setProgress(prev => ({ ...prev, [file.name]: `❌ ${errorData.error || 'Eroare'}` }));
          failedCount++;
        } else {
          const data = await response.json();
          totalChunks += data.chunks_count || 0;
          setProgress(prev => ({
            ...prev,
            [file.name]: `✓ ${data.chunks_count} fragmente`,
          }));
        }
      } catch (err) {
        console.error('Upload error:', err);
        setProgress(prev => ({
          ...prev,
          [file.name]: '❌ Eroare rețea',
        }));
        failedCount++;
      }
    }

    setUploading(false);

    if (failedCount === 0) {
      setMessage(`✓ Am învățat ${totalChunks} fragmente din ${files.length} document(e)`);
      setTimeout(() => onClose(), 2000);
    } else {
      setError(`${failedCount}/${files.length} fișiere au eșuat`);
    }
  };

  return (
    <>
      {/* Modal Backdrop */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
        }}
        onClick={onClose}
      >
        {/* Modal Dialog */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
            padding: '24px',
            maxWidth: '500px',
            width: '90%',
            fontFamily: '"DM Sans", system-ui, sans-serif',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div style={{ marginBottom: '20px' }}>
            <h2 style={{
              margin: '0 0 8px 0',
              fontSize: '18px',
              fontWeight: '600',
              color: '#1a1613',
            }}>
              Încarcă documente
            </h2>
            <p style={{
              margin: 0,
              fontSize: '14px',
              color: '#8a877e',
            }}>
              PDF, DOCX, TXT, HTML (max 50 MB per file)
            </p>
          </div>

          {/* Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: '2px dashed #e3e1d9',
              borderRadius: '8px',
              padding: '32px 16px',
              textAlign: 'center',
              cursor: 'pointer',
              backgroundColor: '#faf9f5',
              marginBottom: '16px',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f5f5f0';
              e.currentTarget.style.borderColor = '#c4893a';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#faf9f5';
              e.currentTarget.style.borderColor = '#e3e1d9';
            }}
          >
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#c4893a" strokeWidth="1.5" style={{ margin: '0 auto 8px' }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            <div style={{ fontSize: '14px', fontWeight: '600', color: '#1a1613', marginBottom: '4px' }}>
              Trage documente aici
            </div>
            <div style={{ fontSize: '12px', color: '#8a877e' }}>
              sau apasă pentru a selecta
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.docx,.txt,.html"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />

          {/* File List */}
          {files.length > 0 && (
            <div style={{ marginBottom: '16px', maxHeight: '200px', overflowY: 'auto' }}>
              {files.map((file) => (
                <div
                  key={file.name}
                  style={{
                    padding: '8px 12px',
                    backgroundColor: '#f5f5f0',
                    borderRadius: '6px',
                    marginBottom: '8px',
                    fontSize: '13px',
                    color: '#1a1613',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span>{file.name}</span>
                  <span style={{ fontSize: '11px', color: '#8a877e' }}>
                    {progress[file.name] || ''}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div style={{
              backgroundColor: '#ffebee',
              border: '1px solid #ef5350',
              color: '#c62828',
              padding: '10px 12px',
              borderRadius: '6px',
              marginBottom: '16px',
              fontSize: '13px',
            }}>
              {error}
            </div>
          )}

          {/* Success Message */}
          {message && (
            <div style={{
              backgroundColor: '#e8f5e9',
              border: '1px solid #4caf50',
              color: '#2e7d32',
              padding: '10px 12px',
              borderRadius: '6px',
              marginBottom: '16px',
              fontSize: '13px',
              fontWeight: '500',
            }}>
              {message}
            </div>
          )}

          {/* Footer */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button
              onClick={onClose}
              disabled={uploading}
              style={{
                padding: '8px 16px',
                backgroundColor: '#f5f5f0',
                border: '1px solid #e3e1d9',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '500',
                color: '#1a1613',
                cursor: uploading ? 'not-allowed' : 'pointer',
                opacity: uploading ? 0.6 : 1,
              }}
            >
              {uploading ? 'Se încarcă...' : 'Anulează'}
            </button>

            <button
              onClick={handleUpload}
              disabled={uploading || files.length === 0}
              style={{
                padding: '8px 16px',
                backgroundColor: files.length > 0 && !uploading ? '#1a1613' : '#ccc',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '600',
                color: '#ffffff',
                cursor: (files.length > 0 && !uploading) ? 'pointer' : 'not-allowed',
              }}
            >
              {uploading ? '⏳ Se procesează...' : 'Încarcă'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
