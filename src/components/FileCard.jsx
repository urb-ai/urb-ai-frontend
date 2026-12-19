import React from 'react';

// Culori și etichete pe format (ca în Claude.ai: card discret, eticheta formatului colorată)
export const FORMAT_STYLE = {
  arhitectura: { label: 'PROIECT', color: '#0f6f8c', kind: 'Proiect de arhitectură interactiv' },
  docx: { label: 'DOCX', color: '#2b579a', kind: 'Document Word' },
  pdf: { label: 'PDF', color: '#c4302b', kind: 'Document PDF' },
  xlsx: { label: 'XLSX', color: '#217346', kind: 'Foaie de calcul Excel' },
  pptx: { label: 'PPTX', color: '#d24726', kind: 'Prezentare PowerPoint' },
  odt: { label: 'ODT', color: '#2b579a', kind: 'Document OpenDocument' },
  ods: { label: 'ODS', color: '#217346', kind: 'Foaie de calcul OpenDocument' },
  rtf: { label: 'RTF', color: '#2b579a', kind: 'Document RTF' },
  txt: { label: 'TXT', color: '#57544d', kind: 'Text' },
  md: { label: 'MD', color: '#57544d', kind: 'Markdown' },
  html: { label: 'HTML', color: '#57544d', kind: 'Pagină HTML' },
  csv: { label: 'CSV', color: '#217346', kind: 'Tabel CSV' },
  json: { label: 'JSON', color: '#57544d', kind: 'Date JSON' },
  odp: { label: 'ODP', color: '#d24726', kind: 'Prezentare OpenDocument' },
  dxf: { label: 'DXF', color: '#b8860b', kind: 'Desen CAD (AutoCAD)' },
  dwg: { label: 'DWG', color: '#b8860b', kind: 'Desen AutoCAD' },
  svg: { label: 'SVG', color: '#6f42c1', kind: 'Planșă vectorială' },
  png: { label: 'PNG', color: '#6f42c1', kind: 'Imagine' },
  ifc: { label: 'IFC', color: '#0f766e', kind: 'Model BIM (ArchiCAD, Allplan, Revit)' },
  glb: { label: 'GLB', color: '#0f766e', kind: 'Model 3D' },
  obj: { label: 'OBJ', color: '#0f766e', kind: 'Model 3D' },
  stl: { label: 'STL', color: '#0f766e', kind: 'Model 3D' },
  geojson: { label: 'GEOJSON', color: '#1d6fa5', kind: 'Date GIS' },
  kml: { label: 'KML', color: '#1d6fa5', kind: 'Google Earth' },
  shp: { label: 'SHP', color: '#1d6fa5', kind: 'Shapefile GIS (arhivă ZIP)', fileExt: 'shp.zip' },
};

export function formatSize(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function fileExt(file) {
  return String(file?.format || file?.filename?.split('.').pop() || '').toLowerCase();
}

export const sameFile = (a, b) => !!a && !!b && a.format === b.format
  && (a.projectId ? a.projectId === b.projectId && a.revision === b.revision : a.downloadUrl === b.downloadUrl);

export function displayName(file) {
  if (file?.format === 'arhitectura') return file.title || 'Proiect de arhitectură';
  const ext = FORMAT_STYLE[fileExt(file)]?.fileExt || fileExt(file);
  if (file?.title) return `${file.title}.${ext}`;
  return file?.filename || `document.${ext}`;
}

export default function FileCard({ file, onClick, active = false }) {
  const ext = fileExt(file);
  const style = FORMAT_STYLE[ext] || { label: ext.toUpperCase() || 'FIȘIER', color: '#57544d', kind: 'Fișier' };
  const size = formatSize(file?.size);

  return (
    <button
      type="button"
      onClick={onClick}
      title="Deschide previzualizarea"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        width: '100%',
        maxWidth: '420px',
        padding: '12px 14px',
        background: active ? '#faf9f5' : '#ffffff',
        border: `1px solid ${active ? '#c9c5b8' : '#e3e1d9'}`,
        borderRadius: '12px',
        cursor: 'pointer',
        textAlign: 'left',
        fontFamily: '"DM Sans", system-ui, sans-serif',
        transition: 'background 0.15s, border-color 0.15s',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = '#faf9f5'; e.currentTarget.style.borderColor = '#d7d4c9'; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = active ? '#faf9f5' : '#ffffff'; e.currentTarget.style.borderColor = active ? '#c9c5b8' : '#e3e1d9'; }}
    >
      <div style={{
        position: 'relative',
        width: 36,
        height: 44,
        flexShrink: 0,
        borderRadius: 6,
        background: '#f5f4ee',
        border: '1px solid #e3e1d9',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        paddingBottom: 6,
        boxSizing: 'border-box',
      }}>
        <span style={{
          fontSize: 8.5,
          fontWeight: 700,
          letterSpacing: '0.3px',
          color: '#ffffff',
          background: style.color,
          borderRadius: 3,
          padding: '1px 4px',
        }}>
          {style.label}
        </span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: '14px',
          fontWeight: 600,
          color: '#1f1e1d',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {displayName(file)}
        </div>
        <div style={{ fontSize: '12px', color: '#8a877e', marginTop: '2px' }}>
          {style.kind}{size ? ` · ${size}` : ''}
        </div>
      </div>
    </button>
  );
}
