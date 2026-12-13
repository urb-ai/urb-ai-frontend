import { useState } from 'react';
import { getAccessToken } from '../api/client';

const PREVIEW_FORMATS = ['pdf', 'html', 'txt', 'md', 'json', 'csv'];
const EXPORT_FORMATS = ['pdf-a', 'odt', 'rtf', 'ods', 'csv', 'json', 'md', 'html', 'txt'];

export default function FilePreviewPanel({ document, onClose }) {
  const [isLoading, setIsLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [showExportMenu, setShowExportMenu] = useState(false);

  const canPreview = PREVIEW_FORMATS.includes(document.format.toLowerCase());
  const previewUrl = canPreview ? `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/documents/${document.id}/preview` : null;

  const handleDownload = async (format = null) => {
    try {
      setIsLoading(true);
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
      const token = await getAccessToken();

      let url;
      if (format) {
        // Export to different format
        const response = await fetch(`${API_URL}/api/documents/${document.id}/export`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ format }),
        });

        if (!response.ok) {
          throw new Error('Export failed');
        }

        const blob = await response.blob();
        url = URL.createObjectURL(blob);
        const filename = `${document.titlu.replace(/[^a-zA-Z0-9]/g, '_')}.${format}`;

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else {
        // Download original via signed URL
        const response = await fetch(`${API_URL}/api/documents/${document.id}/download`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (!response.ok) throw new Error('Download failed');

        // response will redirect to signed URL
      }

      setShowExportMenu(false);
    } catch (err) {
      console.error('Download error:', err);
      alert('Download failed: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        right: 0,
        top: 0,
        width: '400px',
        height: '100vh',
        background: '#faf9f5',
        borderLeft: '1px solid #e3e1d9',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        zIndex: 1000,
        animation: 'slideIn 0.3s ease-out',
      }}
    >
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>

      {/* Header */}
      <div
        style={{
          padding: '16px',
          borderBottom: '1px solid #e3e1d9',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ flex: 1 }}>
          <h3 style={{
            margin: 0,
            fontSize: '14px',
            fontWeight: '600',
            color: '#1f1e1d',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}>
            {document.titlu}
          </h3>
          <p style={{
            margin: '4px 0 0',
            fontSize: '11px',
            color: '#8a877e',
          }}>
            {document.format.toUpperCase()} • {(document.marime / 1024).toFixed(1)} KB
          </p>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            fontSize: '20px',
            cursor: 'pointer',
            color: '#8a877e',
            padding: '0 8px',
          }}
        >
          ✕
        </button>
      </div>

      {/* Preview Area */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          backgroundColor: '#ffffff',
        }}
      >
        {previewError ? (
          <div style={{
            padding: '16px',
            background: '#fff3cd',
            borderRadius: '6px',
            color: '#856404',
            fontSize: '13px',
          }}>
            Preview not available: {previewError}
          </div>
        ) : canPreview ? (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {document.format.toLowerCase() === 'pdf' ? (
              <iframe
                src={previewUrl}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  borderRadius: '6px',
                }}
              />
            ) : (
              <div style={{
                width: '100%',
                height: '100%',
                borderRadius: '6px',
                border: '1px dashed #e3e1d9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#8a877e',
                fontSize: '12px',
              }}>
                Preview loading... (redirecting to preview URL)
              </div>
            )}
          </div>
        ) : (
          <div style={{
            padding: '16px',
            textAlign: 'center',
            color: '#8a877e',
            fontSize: '13px',
          }}>
            Preview not available for {document.format.toUpperCase()} format
          </div>
        )}
      </div>

      {/* Footer - Download Buttons */}
      <div
        style={{
          padding: '16px',
          borderTop: '1px solid #e3e1d9',
          display: 'flex',
          gap: '8px',
          flexDirection: 'column',
        }}
      >
        <button
          onClick={() => handleDownload()}
          disabled={isLoading}
          style={{
            padding: '10px',
            background: '#c96442',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            fontSize: '13px',
            fontWeight: '600',
            opacity: isLoading ? 0.6 : 1,
          }}
        >
          {isLoading ? 'Se descarcă...' : '⬇ Descarcă'}
        </button>

        {EXPORT_FORMATS.length > 0 && (
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              style={{
                width: '100%',
                padding: '10px',
                background: 'transparent',
                color: '#c96442',
                border: '1px solid #c96442',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '600',
              }}
            >
              ➔ Descarcă ca…
            </button>

            {showExportMenu && (
              <div
                style={{
                  position: 'absolute',
                  bottom: '100%',
                  left: 0,
                  right: 0,
                  background: '#fff',
                  border: '1px solid #e3e1d9',
                  borderRadius: '6px',
                  marginBottom: '4px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  zIndex: 10,
                }}
              >
                {EXPORT_FORMATS.map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => {
                      handleDownload(fmt);
                      setShowExportMenu(false);
                    }}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '8px 12px',
                      background: 'transparent',
                      border: 'none',
                      textAlign: 'left',
                      cursor: 'pointer',
                      fontSize: '12px',
                      color: '#1f1e1d',
                      borderBottom: fmt !== EXPORT_FORMATS[EXPORT_FORMATS.length - 1] ? '1px solid #f0f0f0' : 'none',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#f9f9f9';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    {fmt.toUpperCase()}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
