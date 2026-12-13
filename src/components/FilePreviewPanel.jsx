import React from 'react';

export default function FilePreviewPanel({ file, onClose }) {
  if (!file) return null;

  const isPreviewable = file.previewUrl && (file.format === 'pdf' || ['txt', 'md', 'json', 'csv', 'html'].includes(file.format));

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      right: 0,
      width: '50%',
      height: '100vh',
      backgroundColor: '#fff',
      borderLeft: '1px solid #ddd',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 1000,
      boxShadow: '-2px 0 8px rgba(0,0,0,0.1)',
    }}>
      {/* Header */}
      <div style={{
        padding: '16px',
        borderBottom: '1px solid #ddd',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span style={{ fontSize: '14px', fontWeight: 600 }}>{file.filename}</span>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <a href={file.downloadUrl} download style={{ cursor: 'pointer', fontSize: '20px' }}>
            ⬇️
          </a>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '20px',
              padding: 0,
            }}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'auto', padding: '16px' }}>
        {file.previewUrl && file.format === 'pdf' ? (
          <iframe
            src={file.previewUrl}
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              borderRadius: '4px',
            }}
            title="Preview"
          />
        ) : file.previewUrl && ['txt', 'md', 'csv', 'json', 'html'].includes(file.format) ? (
          <PreviewContent url={file.previewUrl} format={file.format} />
        ) : (
          <div style={{ textAlign: 'center', color: '#999', marginTop: '20px' }}>
            Previzualizare indisponibilă
          </div>
        )}
      </div>
    </div>
  );
}

function PreviewContent({ url, format }) {
  const [content, setContent] = React.useState('Loading...');

  React.useEffect(() => {
    fetch(url)
      .then(r => r.text())
      .then(setContent)
      .catch(() => setContent('Error loading preview'));
  }, [url]);

  return (
    <pre style={{
      backgroundColor: '#f5f5f5',
      padding: '12px',
      borderRadius: '4px',
      fontSize: '12px',
      lineHeight: 1.5,
      whiteSpace: 'pre-wrap',
      wordWrap: 'break-word',
    }}>
      {content}
    </pre>
  );
}
