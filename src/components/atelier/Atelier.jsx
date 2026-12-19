import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Plan from './Plan';
import { act, download, openProject } from './api';
import { ChecksPanel, ExportPanel, Inspector, ParametersPanel, VersionsPanel } from './panels';
import './atelier.css';

const Model3D = lazy(() => import('./Model3D'));
const meters = (v) => String(v).replace('.', ',');

/** Atelierul proiectului: toate vederile provin din același model, iar modificările sunt calculate de motor, fără AI. */
export default function Atelier({ file, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [tab, setTab] = useState(file.architectureExport ? 'export' : 'plan-P');
  const [sub, setSub] = useState({});
  const [drawer, setDrawer] = useState(null); // 'parametri' | 'versiuni' | 'straturi'
  const [selected, setSelected] = useState(null);
  const [hidden, setHidden] = useState([]);
  const [full, setFull] = useState(false);
  const [notice, setNotice] = useState('');
  const frames = useRef({});

  const load = useCallback(async (signal) => {
    try {
      const next = await openProject(file.projectId, signal);
      if (!signal?.aborted) setData(next);
      return true;
    } catch (e) {
      if (!signal?.aborted) setError(e.message);
      return false;
    }
  }, [file.projectId]);

  // o revizie făcută din chat aduce un număr nou de versiune pe card
  useEffect(() => {
    const ctrl = new AbortController();
    load(ctrl.signal);
    return () => ctrl.abort();
  }, [load, file.revision]);

  const run = useCallback(async (action, body, label) => {
    setBusy(label || 'Se recalculează…');
    setError('');
    try {
      const next = await act(file.projectId, action, body);
      setData(next);
      setNotice(next.changes?.length ? `Actualizat în toate vederile: ${next.changes.join('; ')}` : '');
      return true;
    } catch (e) {
      setError(e.message);
      if (e.status === 409) load();
      return false;
    } finally {
      setBusy('');
    }
  }, [file.projectId, load]);

  const head = data?.project.head;
  const edit = useCallback((ops) => run('edit', { ops, head }), [run, head]);

  useEffect(() => {
    const key = (e) => {
      if (e.target.closest?.('input, textarea, select')) return;
      if (e.key === 'Escape') {
        if (selected) setSelected(null);
        else if (drawer) setDrawer(null);
        else if (full) setFull(false);
        else onClose?.();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !busy && data) {
        const redo = e.shiftKey;
        if (redo ? data.project.canRedo : data.project.canUndo) {
          e.preventDefault();
          run(redo ? 'redo' : 'undo');
        }
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [selected, drawer, full, onClose, busy, data, run]);

  const tabs = useMemo(() => {
    if (!data) return [];
    const of = (kind) => data.views.filter((v) => v.kind === kind);
    return [
      ...of('plan').map((v) => [v.id, v.title.replace(/^Plan /, '').replace(/^./, (c) => c.toUpperCase()), [v]]),
      ['acoperis', 'Acoperiș', of('roof')],
      ['fatade', 'Fațade', of('facade')],
      ['sectiuni', 'Secțiuni', of('section')],
      ...(of('site').length ? [['amplasare', 'Amplasare', of('site')]] : []),
      ['3d', 'Model 3D'],
      ['verificari', 'Verificări'],
      ['export', 'Export'],
    ];
  }, [data]);
  const sheets = tabs.find(([id]) => id === tab)?.[2];
  const view = sheets && (sheets.find((v) => v.id === sub[tab]) || sheets[0]);
  const counts = data?.model.validation.counts;
  const toggle = (name) => setDrawer(drawer === name ? null : name);

  const showElement = (id) => {
    setTab(id.includes('-E1-') && data.views.some((v) => v.id === 'plan-E1') ? 'plan-E1' : 'plan-P');
    setSelected(id);
  };
  const save = async (format, v) => {
    setBusy('Se pregătește fișierul…');
    setError('');
    try {
      await download(data.project, format, v);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <aside className={full ? 'atelier at-full' : 'atelier'} aria-label="Atelier de arhitectură">
      <header>
        <div className="at-title">
          <strong>{data?.project.title || file.title || 'Proiect de arhitectură'}</strong>
          <small>{data ? `Versiunea ${head} · ${meters(data.model.building.width)} × ${meters(data.model.building.depth)} m · ${data.model.project.heightRegime}` : 'Se deschide proiectul…'}</small>
        </div>
        <button type="button" disabled={!data?.project.canUndo || !!busy} onClick={() => run('undo')} title="Anulează (Ctrl+Z)">Undo</button>
        <button type="button" disabled={!data?.project.canRedo || !!busy} onClick={() => run('redo')} title="Refă (Ctrl+Shift+Z)">Redo</button>
        <button type="button" disabled={!data} aria-pressed={drawer === 'versiuni'} onClick={() => toggle('versiuni')}>Versiuni</button>
        <button type="button" aria-pressed={full} onClick={() => setFull(!full)}>{full ? 'Restrânge' : 'Ecran complet'}</button>
        <button type="button" onClick={onClose} aria-label="Închide atelierul">✕</button>
      </header>
      {data && (
        <nav aria-label="Vederi">
          {tabs.map(([id, name]) => (
            <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); setError(''); }}>
              {name}
              {id === 'verificari' && counts.error + counts.warning > 0 && <em className={counts.error ? 'at-error' : 'at-warning'}>{counts.error + counts.warning}</em>}
            </button>
          ))}
        </nav>
      )}
      {error && (
        <p className="at-message at-error" role="alert">
          {error} {!data && <button type="button" onClick={() => { setError(''); load(); }}>Reîncearcă</button>}
          {data && <button type="button" onClick={() => setError('')} aria-label="Închide mesajul">✕</button>}
        </p>
      )}
      {!error && notice && <p className="at-message" role="status">{notice} <button type="button" onClick={() => setNotice('')} aria-label="Închide mesajul">✕</button></p>}
      {!data && !error && <p className="at-message" role="status">Se încarcă planșele…</p>}
      {data && (
        <div className="at-body" aria-busy={!!busy}>
          <div className="at-main">
            {(view || tab === '3d') && (
              <div className="at-bar">
                {sheets?.length > 1 && sheets.map((v) => (
                  <button key={v.id} type="button" aria-pressed={view.id === v.id} onClick={() => setSub({ ...sub, [tab]: v.id })}>{v.title.replace(/^(Fațada|Secțiunea) /, '')}</button>
                ))}
                {view && <span>Scara planșei 1:{view.scale}</span>}
                <i />
                {view && <button type="button" aria-pressed={drawer === 'straturi'} onClick={() => toggle('straturi')}>Straturi</button>}
                <button type="button" aria-pressed={drawer === 'parametri'} onClick={() => toggle('parametri')}>Parametri</button>
              </div>
            )}
            {view && <Plan view={view} frames={frames} hidden={hidden} selected={selected} onSelect={setSelected} />}
            {tab === '3d' && (
              <Suspense fallback={<p className="at-message">Se încarcă modelul 3D…</p>}>
                <Model3D project={data.project} levels={data.model.levels} terrain={data.model.building.terrain} selected={selected} onSelect={setSelected} />
              </Suspense>
            )}
            {tab === 'verificari' && <ChecksPanel validation={data.model.validation} onElement={showElement} />}
            {tab === 'export' && <ExportPanel data={data} busy={!!busy} wanted={file.architectureExport} onDownload={save} />}
            {(view || tab === '3d') && selected && (
              <Inspector key={`${selected}-${head}`} id={selected} model={data.model} busy={!!busy} onEdit={edit} onClose={() => setSelected(null)} />
            )}
            {busy && <div className="at-busy" role="status">{busy}</div>}
          </div>
          {drawer === 'parametri' && (
            <ParametersPanel key={head} data={data} busy={!!busy} onEdit={edit} onVariant={(index) => run('variant', { index }, 'Se schimbă compartimentarea…')} onClose={() => setDrawer(null)} />
          )}
          {drawer === 'versiuni' && (
            <VersionsPanel project={data.project} busy={!!busy} onRestore={(revision) => run('restore', { revision }, 'Se deschide versiunea…')} onClose={() => setDrawer(null)} />
          )}
          {drawer === 'straturi' && view && (
            <section className="at-drawer" aria-label="Straturi">
              <h3>Straturi <button type="button" onClick={() => setDrawer(null)} aria-label="Închide">✕</button></h3>
              {view.layers.map((l) => (
                <label key={l} className="at-check">
                  <input type="checkbox" checked={!hidden.includes(l)} onChange={() => setHidden(hidden.includes(l) ? hidden.filter((x) => x !== l) : [...hidden, l])} />
                  <span style={{ background: data.layers[l].color }} />{data.layers[l].name}
                </label>
              ))}
              <button type="button" onClick={() => setHidden([])}>Arată toate</button>
            </section>
          )}
        </div>
      )}
    </aside>
  );
}
