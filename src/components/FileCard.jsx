import React from 'react';

const ICONS = {
  docx: '📄',
  pdf: '📑',
  xlsx: '📊',
  pptx: '🎯',
  odt: '📄',
  rtf: '📝',
  txt: '📋',
  md: '📝',
  html: '🌐',
  csv: '📊',
  json: '{}',
  ods: '📊',
};

export default function FileCard({ file, onClick }) {
  const icon = ICONS[file.format] || '📎';
  const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
  const size = file.size > 1024 * 1024 ? `${sizeMB} MB` : `${(file.size / 1024).toFixed(0)} KB`;

  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '10px',
        marginTop: '8px',
        backgroundColor: '#f0f0f0',
        borderRadius: '8px',
        cursor: 'pointer',
        border: '1px solid #ddd',
        transition: 'all 0.2s',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = '#e8e8e8';
        e.currentTarget.style.borderColor = '#999';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = '#f0f0f0';
        e.currentTarget.style.borderColor = '#ddd';
      }}
    >
      <span style={{ fontSize: '20px' }}>{icon}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '12px', fontWeight: 500, color: '#333', wordBreak: 'break-word' }}>
          {file.filename}
        </div>
        <div style={{ fontSize: '11px', color: '#666' }}>
          {file.format.toUpperCase()} • {size}
        </div>
      </div>
    </div>
  );
}
