import React, { Suspense, lazy, useEffect, useState } from 'react';
import { FORMAT_STYLE, fileExt, displayName, formatSize } from './FileCard';

const PANEL_WIDTH = 'min(52vw, 820px)';
const Atelier = lazy(() => import('./atelier/Atelier'));
// aceeași lățime ca în atelier.css
export const panelWidth = (file) => (file?.projectId ? 'min(60vw, 1180px)' : PANEL_WIDTH);

const TEXT_FORMATS = ['txt', 'md', 'csv', 'json', 'html'];

// Descărcare cu numele corect (atributul download e ignorat pentru fișiere de pe alt domeniu)
async function downloadFile(file) {
  const name = displayName(file);
  try {
    const res = await fetch(file.downloadUrl);
    if (!res.ok) throw new Error(String(res.status));
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch {
    window.open(file.downloadUrl, '_blank', 'noopener');
  }
}

function IconButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      style={{
        width: 32,
        height: 32,
        borderRadius: 8,
        border: 'none',
        background: 'transparent',
        color: '#57544d',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'background 0.15s',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = '#f0eee6'; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
    >
      {children}
    </button>
  );
}

function TextPreview({ url, format }) {
  const [content, setContent] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    setContent(null);
    setError(false);
    fetch(url)
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((t) => { if (alive) setContent(t); })
      .catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [url]);
  if (error) return <Message text="Previzualizarea nu a putut fi încărcată." />;
  if (content === null) return <Message text="Se încarcă previzualizarea…" />;
  if (format === 'html') {
    return <iframe title="Previzualizare" srcDoc={content} sandbox="" style={{ width: '100%', height: '100%', border: 'none', background: '#fff' }} />;
  }
  return (
    <pre style={{
      margin: 0,
      padding: '20px 24px',
      fontFamily: format === 'md' ? '"DM Sans", system-ui, sans-serif' : 'ui-monospace, Consolas, monospace',
      fontSize: 13,
      lineHeight: 1.6,
      color: '#1f1e1d',
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word',
    }}>
      {content}
    </pre>
  );
}

// Fallback pentru documente Word vechi fără copie PDF: conversie în browser
function DocxPreview({ url }) {
  const [html, setHtml] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const buf = await (await fetch(url)).arrayBuffer();
        const mammoth = await import('mammoth');
        const result = await mammoth.convertToHtml({ arrayBuffer: buf });
        if (alive) setHtml(result.value);
      } catch {
        if (alive) setError(true);
      }
    })();
    return () => { alive = false; };
  }, [url]);
  if (error) return <Message text="Previzualizarea nu a putut fi încărcată." />;
  if (html === null) return <Message text="Se încarcă previzualizarea…" />;
  return (
    <div
      style={{ padding: '32px 40px', fontFamily: 'Arial, sans-serif', fontSize: 14, lineHeight: 1.6, color: '#1f1e1d' }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function Message({ text }) {
  return (
    <div style={{
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#8a877e',
      fontSize: 14,
      fontFamily: '"DM Sans", system-ui, sans-serif',
      padding: 24,
      textAlign: 'center',
    }}>
      {text}
    </div>
  );
}

export default function FilePreviewPanel({ file, onClose }) {
  useEffect(() => {
    if (!file || file.projectId) return undefined; // atelierul are propriile taste
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [file, onClose]);

  if (!file) return null;
  if (file.projectId) {
    return (
      <Suspense fallback={null}>
        <Atelier key={`${file.projectId}-${file.architectureExport || ''}`} file={file} onClose={onClose} />
      </Suspense>
    );
  }

  const ext = fileExt(file);
  const style = FORMAT_STYLE[ext] || { label: ext.toUpperCase(), kind: 'Fișier' };
  const size = formatSize(file.size);

  let body;
  if (file.previewUrl && !TEXT_FORMATS.includes(ext)) {
    // PDF sau copia PDF a unui document Office
    body = <iframe title="Previzualizare" src={`${file.previewUrl}#toolbar=0&navpanes=0`} style={{ width: '100%', height: '100%', border: 'none', background: '#f5f4ee' }} />;
  } else if (TEXT_FORMATS.includes(ext) && (file.previewUrl || file.downloadUrl)) {
    body = <TextPreview url={file.previewUrl || file.downloadUrl} format={ext} />;
  } else if (ext === 'docx' && file.downloadUrl) {
    body = <DocxPreview url={file.downloadUrl} />;
  } else {
    body = <Message text="Previzualizarea nu este disponibilă pentru acest fișier. Îl poți descărca." />;
  }

  return (
    <aside
      aria-label="Previzualizare fișier"
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        width: PANEL_WIDTH,
        background: '#ffffff',
        borderLeft: '1px solid #e3e1d9',
        boxShadow: '-8px 0 24px rgba(0,0,0,0.06)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 900,
        fontFamily: '"DM Sans", system-ui, sans-serif',
      }}
    >
      <header style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '12px 12px 12px 20px',
        borderBottom: '1px solid #e3e1d9',
        flexShrink: 0,
      }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#1f1e1d', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {displayName(file)}
          </div>
          <div style={{ fontSize: 12, color: '#8a877e', marginTop: 2 }}>
            {style.kind}{size ? ` · ${size}` : ''}
          </div>
        </div>
        <IconButton label="Descarcă" onClick={() => downloadFile(file)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
        </IconButton>
        <IconButton label="Închide" onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </IconButton>
      </header>
      <div style={{ flex: 1, minHeight: 0, overflow: 'auto', background: '#f5f4ee' }}>
        {body}
      </div>
    </aside>
  );
}
