import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Plan from './Plan';
import { act, download, openProject } from './api';
import { ChecksPanel, ConceptPanel, ExportPanel, Inspector, ParametersPanel, SummaryPanel, VersionsPanel } from './panels';
import './atelier.css';

const Model3D = lazy(() => import('./Model3D'));
const meters = (v) => String(v).replace('.', ',');
const QUICK = { Cote: ['COTE', 'NIVELURI'], Axe: ['AXE'], Texte: ['TEXT'], Mobilier: ['MOBILIER', 'SANITARE'], Zone: ['ZONE'] };
const short = (v) => v.title.replace(/^(Plan|Fațada|Secțiunea) /, '').replace(/^./, (c) => c.toUpperCase());

/** Detaliile pe care se poate încadra planșa: numai elemente prezente în ea. */
function details(view, model) {
  let list = [];
  if (view.kind === 'plan') list = model.rooms.filter((r) => !r.void).map((r) => [r.id, r.name]);
  else if (view.kind === 'facade') list = model.openings.filter((o) => o.exterior).map((o) => [o.id, `${o.mark} · ${model.levels.find((l) => l.id === o.levelId).name}`]);
  else if (view.kind === 'section') list = [...model.stairs.map((x) => [x.id, model.stairs.length > 1 ? `Scara ${x.from}–${x.to}` : 'Scara']), ['AC-1-A', 'Acoperiș']];
  return list.filter(([id]) => view.svg.includes(`<path data-id="${id}"`));
}

/** Atelierul proiectului: toate vederile provin din același model, iar modificările sunt calculate de motor, fără AI. */
export default function Atelier({ file, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [tab, setTab] = useState(file.architectureExport ? 'export' : 'planuri');
  const [sub, setSub] = useState({});
  const [drawer, setDrawer] = useState(null); // 'parametri' | 'concept' | 'versiuni' | 'straturi'
  const [selected, setSelected] = useState(null);
  const [hidden, setHidden] = useState([]);
  const [full, setFull] = useState(false);
  const [notice, setNotice] = useState('');
  const frames = useRef({});
  const control = useRef(null);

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
      setNotice(next.changes?.length ? `Actualizat în toate vederile: ${next.changes.join('; ')}` : next.already?.length ? `Nicio schimbare. ${next.already.join('; ')}` : '');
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
  const place = useCallback((body) => run('place', { ...body, head }, 'Se recompartimentează casa…'), [run, head]);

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
      ['planuri', 'Planuri', of('plan')],
      ['fatade', 'Fațade', of('facade')],
      ['sectiuni', 'Secțiuni', of('section')],
      ['acoperis', 'Acoperiș', of('roof')],
      ['3d', 'Model 3D'],
      ...(of('site').length ? [['amplasare', 'Amplasare', of('site')]] : []),
    ];
  }, [data]);
  const sheets = tabs.find(([id]) => id === tab)?.[2];
  const view = sheets && (sheets.find((v) => v.id === sub[tab]) || sheets[0]);
  const focusable = view ? details(view, data.model) : [];
  const quick = view ? Object.entries(QUICK).filter(([, ls]) => ls.some((l) => view.layers.includes(l))) : [];
  const open = (id) => { setTab(id); setError(''); };
  const counts = data?.model.validation.counts;
  const toggle = (name) => setDrawer(drawer === name ? null : name);

  const showElement = (id) => {
    setTab('planuri');
    const plan = `plan-${id.match(/-(E\d)-/)?.[1] || 'P'}`;
    setSub({ ...sub, planuri: data.views.some((v) => v.id === plan) ? plan : 'plan-P' });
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
        <b className="at-brand">Urb<span>AI</span></b>
        <div className="at-title">
          <strong>{data?.project.title || file.title || 'Proiect de arhitectură'}</strong>
          <small>{data ? `Versiunea ${head} · ${meters(data.model.building.width)} × ${meters(data.model.building.depth)} m · ${data.model.project.heightRegime}` : 'Se deschide proiectul…'}</small>
        </div>
        {data && (
          <button type="button" aria-pressed={tab === 'verificari'} onClick={() => open('verificari')}>
            Reguli · {data.model.validation.rules.length}
            {counts.error + counts.warning > 0 && <em className={counts.error ? 'at-error' : 'at-warning'} title="De verificat">{counts.error + counts.warning}</em>}
          </button>
        )}
        <button type="button" disabled={!data?.project.canUndo || !!busy} onClick={() => run('undo')} title="Anulează (Ctrl+Z)">Undo</button>
        <button type="button" disabled={!data?.project.canRedo || !!busy} onClick={() => run('redo')} title="Refă (Ctrl+Shift+Z)">Redo</button>
        <button type="button" disabled={!data} aria-pressed={drawer === 'concept'} onClick={() => toggle('concept')}>Concept</button>
        <button type="button" disabled={!data} aria-pressed={drawer === 'versiuni'} onClick={() => toggle('versiuni')}>Versiuni</button>
        <button type="button" className="at-accent" disabled={!data} aria-pressed={tab === 'export'} onClick={() => open('export')}>Export</button>
        <button type="button" onClick={onClose} aria-label="Închide atelierul">✕</button>
      </header>
      {data && (
        <nav aria-label="Vederi">
          {tabs.map(([id, name]) => <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => open(id)}>{name}</button>)}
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
                  <button key={v.id} type="button" aria-pressed={view.id === v.id} onClick={() => setSub({ ...sub, [tab]: v.id })}>{short(v)}</button>
                ))}
                {tab === '3d' && ['SE', 'NV', 'Sud', 'Nord', 'Vest', 'Est'].map((v) => <button key={v} type="button" onClick={() => control.current?.look(v)}>{v}</button>)}
                <i />
                {focusable.length > 0 && (
                  <select aria-label="Detaliu" value="" onChange={(e) => control.current?.focus(e.target.value)}>
                    <option value="" disabled>Detalii</option>
                    {focusable.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                  </select>
                )}
                <button type="button" onClick={() => control.current?.zoom(1 / 1.35)} aria-label="Micșorează">−</button>
                <button type="button" onClick={() => control.current?.fit()}>Încadrare</button>
                <button type="button" onClick={() => control.current?.zoom(1.35)} aria-label="Mărește">+</button>
                <button type="button" aria-pressed={full} onClick={() => setFull(!full)}>{full ? 'Restrânge' : 'Extinde'}</button>
              </div>
            )}
            {view && <Plan view={view} frames={frames} hidden={hidden} selected={selected} onSelect={setSelected} control={control} />}
            {view && (
              <footer className="at-foot">
                <strong>{view.title} · 1:{view.scale}</strong>
                <div>
                  {quick.map(([name, ls]) => {
                    const on = !ls.every((x) => hidden.includes(x));
                    return <label key={name}><input type="checkbox" checked={on} onChange={() => setHidden(on ? [...hidden, ...ls] : hidden.filter((x) => !ls.includes(x)))} />{name}</label>;
                  })}
                  <button type="button" aria-pressed={drawer === 'straturi'} onClick={() => toggle('straturi')}>Straturi</button>
                </div>
                <span>Clic pe element: modifică</span>
              </footer>
            )}
            {tab === '3d' && (
              <Suspense fallback={<p className="at-message">Se încarcă modelul 3D…</p>}>
                <Model3D project={data.project} levels={data.model.levels} terrain={data.model.building.terrain} size={[data.model.building.width, data.model.building.depth, data.model.roof.ridgeZ]} selected={selected} onSelect={setSelected} control={control} />
              </Suspense>
            )}
            {tab === 'verificari' && <ChecksPanel validation={data.model.validation} onElement={showElement} />}
            {tab === 'export' && <ExportPanel data={data} busy={!!busy} wanted={file.architectureExport} onDownload={save} />}
            {(view || tab === '3d') && selected && (
              <Inspector key={`${selected}-${head}`} id={selected} model={data.model} places={data.places} busy={!!busy} onEdit={edit} onPlace={place} onClose={() => setSelected(null)} />
            )}
            {busy && <div className="at-busy" role="status">{busy}</div>}
          </div>
          {!(drawer === 'straturi' ? view : drawer) && (
            <SummaryPanel key={head} data={data} busy={!!busy} onEdit={edit} onReset={() => run('restore', { revision: 1 }, 'Se deschide versiunea inițială…')} onMore={() => setDrawer('parametri')} />
          )}
          {drawer === 'parametri' && (
            <ParametersPanel key={head} data={data} busy={!!busy} onEdit={edit} onVariant={(index) => run('variant', { index }, 'Se schimbă compartimentarea…')} onClose={() => setDrawer(null)} />
          )}
          {drawer === 'concept' && <ConceptPanel key={head} data={data} busy={!!busy} onEdit={edit} onClose={() => setDrawer(null)} />}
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
