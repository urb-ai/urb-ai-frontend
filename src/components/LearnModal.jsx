import { useState } from 'react';
import UploadDocuments from './UploadDocuments';

export default function LearnModal({ onClose }) {
  const [mode, setMode] = useState(null); // 'upload', 'save_message', or null

  if (mode === 'upload') {
    return (
      <UploadDocuments onClose={() => { setMode(null); onClose(); }} />
    );
  }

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
              Învață din documente
            </h2>
            <p style={{
              margin: 0,
              fontSize: '14px',
              color: '#8a877e',
            }}>
              Încarcă fișiere sau salvează mesaje pe care vrei să le refolosești
            </p>
          </div>

          {/* Options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
            {/* Upload Documents */}
            <button
              onClick={() => setMode('upload')}
              style={{
                width: '100%',
                padding: '14px 16px',
                backgroundColor: '#f5f5f0',
                border: '1px solid #e3e1d9',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '500',
                color: '#1a1613',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = '#ede9df';
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = '#f5f5f0';
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2v20M2 12h20"/>
              </svg>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: '600' }}>Încarcă documente</div>
                <div style={{ fontSize: '12px', color: '#8a877e', fontWeight: '400' }}>
                  PDF, DOCX, TXT, HTML
                </div>
              </div>
            </button>

            {/* Save Message (TODO: implement in ETAPA 4) */}
            <button
              disabled
              style={{
                width: '100%',
                padding: '14px 16px',
                backgroundColor: '#e3e1d9',
                border: '1px solid #d9d5ca',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '500',
                color: '#8a877e',
                cursor: 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                <polyline points="17 21 17 13 7 13 7 21"/>
                <polyline points="7 3 7 8 15 8"/>
              </svg>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: '600' }}>Salvează mesaj</div>
                <div style={{ fontSize: '12px', fontWeight: '400' }}>
                  Soon...
                </div>
              </div>
            </button>
          </div>

          {/* Footer */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button
              onClick={onClose}
              style={{
                padding: '8px 16px',
                backgroundColor: '#f5f5f0',
                border: '1px solid #e3e1d9',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '500',
                color: '#1a1613',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = '#ede9df';
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = '#f5f5f0';
              }}
            >
              Anulează
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
