import { useState } from 'react';

const FILE_ICONS = {
  pdf: '📄',
  docx: '📋',
  xlsx: '📊',
  pptx: '🎯',
  odt: '📝',
  rtf: '📃',
  ods: '📈',
  txt: '📰',
  html: '🌐',
  md: '📑',
  json: '{}',
  csv: '📋',
};

export default function FileCard({ document, onPreview }) {
  const icon = FILE_ICONS[document.format.toLowerCase()] || '📎';
  const sizeMB = (document.marime / 1024 / 1024).toFixed(2);
  const size = document.marime > 1024 * 1024 ? `${sizeMB} MB` : `${(document.marime / 1024).toFixed(1)} KB`;
  const date = new Date(document.created_at).toLocaleDateString('ro-RO');

  return (
    <div
      onClick={() => onPreview(document)}
      style={{
        background: '#ffffff',
        border: '1px solid #e3e1d9',
        borderRadius: '8px',
        padding: '12px',
        cursor: 'pointer',
        marginBottom: '8px',
        transition: 'all 0.2s',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = '#faf9f5';
        e.currentTarget.style.borderColor = '#c96442';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = '#ffffff';
        e.currentTarget.style.borderColor = '#e3e1d9';
      }}
    >
      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
        <div style={{ fontSize: '24px', flexShrink: 0 }}>{icon}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: '13px',
            fontWeight: '600',
            color: '#1f1e1d',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            marginBottom: '4px',
          }}>
            {document.titlu}
          </div>
          <div style={{
            fontSize: '11px',
            color: '#8a877e',
            display: 'flex',
            gap: '12px',
          }}>
            <span>{document.format.toUpperCase()}</span>
            <span>{size}</span>
            <span>{date}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
