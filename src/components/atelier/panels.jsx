import { useState } from 'react';

const fmt = (v, d = 2) => Number(v).toLocaleString('ro-RO', { maximumFractionDigits: d });
const STATUS = { error: 'Eroare', warning: 'Avertisment', manual_review: 'Analiză manuală', not_implemented: 'Neimplementată', recommendation: 'Recomandare', passed: 'Verificată' };
const CHECK_STATUS = { ...STATUS, passed: 'Trecută' };

/** Câmp numeric: valoarea se aplică la Enter sau la ieșirea din câmp, numai dacă s-a schimbat. */
function Field({ label, value, unit = 'cm', step, onApply, disabled }) {
  const k = unit === 'cm' ? 100 : 1;
  const shown = String(Math.round(value * k * 1000) / 1000);
  const [text, setText] = useState(shown);
  const inc = step ?? (unit === 'm' ? 0.1 : 1);
  const apply = async (raw) => {
    const n = Number(String(raw).replace(',', '.'));
    if (String(raw).trim() === '' || !Number.isFinite(n)) { setText(shown); return; }
    if (Math.abs(n - Number(shown)) < 1e-6) return;
    if (!await onApply(Math.round((n / k) * 1e5) / 1e5)) setText(shown);
  };
  const bump = (d) => {
    const n = Math.round(((Number(text.replace(',', '.')) || 0) + d) * 1000) / 1000;
    setText(String(n));
    apply(n);
  };
  const keep = (e) => e.preventDefault(); // butoanele nu declanșează și ieșirea din câmp
  return (
    <div className="at-field">
      <label>{label}
        <span>
          <input type="text" inputMode="decimal" aria-label={label} value={text} disabled={disabled} onChange={(e) => setText(e.target.value)}
            onBlur={() => apply(text)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /> {unit}
        </span>
      </label>
      <button type="button" disabled={disabled} aria-label={`${label}: scade`} onMouseDown={keep} onClick={() => bump(-inc)}>−</button>
      <button type="button" disabled={disabled} aria-label={`${label}: crește`} onMouseDown={keep} onClick={() => bump(inc)}>+</button>
    </div>
  );
}

/** Glisor: valoarea se vede imediat, iar motorul recalculează la eliberare. */
function Slider({ label, value, min, max, step, unit, digits = 2, disabled, onApply }) {
  const [draft, setDraft] = useState(value);
  const commit = async () => { if (Math.abs(draft - value) > 1e-6 && !await onApply(draft)) setDraft(value); };
  return (
    <label className="at-slider">
      <span>{label}<b>{draft.toLocaleString('ro-RO', { minimumFractionDigits: digits, maximumFractionDigits: digits })} {unit}</b></span>
      <input type="range" aria-label={`Glisor ${label.toLowerCase()}`} min={min} max={max} step={step} value={draft} disabled={disabled}
        onChange={(e) => setDraft(Number(e.target.value))} onPointerUp={commit} onKeyUp={commit} />
    </label>
  );
}

const ROOFS = { gable: ['Două ape', 'două ape'], hip: ['Patru ape', 'patru ape'], flat: ['Terasă', 'terasă'] };
const isFlat = (model) => model.roof.type === 'terasă';

/** Tipul acoperișului: compartimentarea și ceilalți parametri rămân, iar schimbarea este o versiune nouă. */
function RoofType({ model, busy, onEdit }) {
  const current = Object.keys(ROOFS).find((k) => ROOFS[k][1] === model.roof.type);
  return (
    <label className="at-select">Tip acoperiș
      <select value={current} disabled={busy} onChange={(e) => onEdit([{ op: 'setRoof', value: e.target.value }])}>
        {Object.entries(ROOFS).map(([k, [name]]) => <option key={k} value={k}>{name}</option>)}
      </select>
    </label>
  );
}

/** Clădire din schiță: orice funcțiune și contur; pozițiile și conturul se schimbă în chat. */
const isSketch = (model) => model.building.kind === 'schita';

const Rows = ({ rows }) => <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
const two = (v) => v.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const elevation = (v) => (Math.abs(v) < 0.005 ? '±0,00' : `${v > 0 ? '+' : '−'}${two(Math.abs(v))}`);

export function SummaryPanel({ data, busy, onEdit, onReset, onMore }) {
  const { parameters: p, levels, roof, areas, stairs, building, project } = data.model;
  return (
    <section className="at-drawer at-summary" aria-label="Volumetrie">
      <h4>Volumetrie</h4>
      <h3>{project.title}</h3>
      {levels.map((l) => (
        <Slider key={l.id} label={`Înălțime ${l.name.toLowerCase()}`} value={l.height} min={isSketch(data.model) ? 2.8 : 2.6} max={isSketch(data.model) ? 6 : 4} step={0.05} unit="m" disabled={busy} onApply={(value) => onEdit([{ op: 'setStoreyHeight', levelId: l.id, value }])} />
      ))}
      <Slider label="Termoizolație" value={Math.round(p.insulation * 1000) / 10} min={5} max={30} step={1} digits={0} unit="cm" disabled={busy} onApply={(v) => onEdit([{ op: 'setParameter', key: 'insulation', value: v / 100 }])} />
      <RoofType model={data.model} busy={busy} onEdit={onEdit} />
      {isFlat(data.model)
        ? <Slider label="Înălțime atic" value={Math.round(p.parapet * 1000) / 10} min={15} max={120} step={5} digits={0} unit="cm" disabled={busy} onApply={(v) => onEdit([{ op: 'setParameter', key: 'parapet', value: v / 100 }])} />
        : <Slider label="Panta acoperișului" value={p.roofPitch} min={15} max={50} step={1} digits={0} unit="°" disabled={busy} onApply={(value) => onEdit([{ op: 'setParameter', key: 'roofPitch', value }])} />}
      <Rows rows={[
        ...levels.map((l) => [`Liber ${l.name.toLowerCase()}`, `${two(l.clearHeight)} m`]),
        ...(isFlat(data.model) ? [['Terasă finită', `${elevation(roof.terraceZ)} m`], ['Atic', `${elevation(roof.ridgeZ)} m`]] : [['Streașină', `${elevation(roof.eaveZ)} m`], ['Coamă', `${elevation(roof.ridgeZ)} m`]]),
        ...stairs.map((s) => [`${stairs.length > 1 ? `${new Set(stairs.map((x) => x.core)).size > 1 ? `Scara ${s.core.slice(5)}, ` : ''}${s.from}–${s.to}: ` : ''}${s.risers} contratrepte`, `${two(s.riser * 100)} cm`]),
      ]} />
      <button type="button" className="at-wide" disabled={busy || data.project.head === 1} onClick={onReset}>Revino la versiunea inițială</button>
      <button type="button" className="at-wide" onClick={onMore}>Toți parametrii</button>
      <hr />
      <h4>Program</h4>
      <Rows rows={[
        ['Gabarit', `${fmt(building.width)} × ${fmt(building.depth)} m`], [isSketch(data.model) ? 'Construit la sol' : 'Construit pe nivel', `${fmt(areas.footprint)} m²`], ['Desfășurat', `${fmt(areas.gross)} m²`], ['Util', `${fmt(areas.useful, 1)} m²`],
        ...(areas.pot != null ? [['POT / CUT', `${fmt(areas.pot, 1)}% / ${fmt(areas.cut)}`]] : []),
      ]} />
      <p className="at-info">Studiu de compartimentare. Modificările se recalculează în toate vederile, fără credite. Structura, fundațiile și scara sunt propuneri și cer verificări de specialitate.</p>
    </section>
  );
}

const Close = ({ onClose }) => <button type="button" onClick={onClose} aria-label="Închide">✕</button>;

export function ParametersPanel({ data, busy, onEdit, onVariant, onClose }) {
  const p = data.model.parameters;
  const field = (key, label, unit, step) => (
    <Field key={key} label={label} unit={unit} step={step} value={p[key]} disabled={busy} onApply={(value) => onEdit([{ op: 'setParameter', key, value }])} />
  );
  return (
    <section className="at-drawer" aria-label="Parametri">
      <h3>Parametri <Close onClose={onClose} /></h3>
      <p>Modificările sunt calculate de motor. Nu consumă credite.</p>
      <h4>Gabarit</h4>
      {field('width', 'Lățime est-vest', 'm')}
      {field('depth', 'Adâncime nord-sud', 'm')}
      <h4>Pereți</h4>
      {field('insulation', 'Termoizolație')}
      {field('extCore', 'Zidărie exterioară', 'cm', 5)}
      {field('bearing', 'Portanți interiori', 'cm', 5)}
      {field('partition', 'Despărțitori')}
      {!isSketch(data.model) && (
        <label className="at-select">La schimbarea termoizolației rămâne fix
          <select value={p.reference} disabled={busy} onChange={(e) => onEdit([{ op: 'setReference', value: e.target.value }])}>
            <option value="outer">conturul exterior al casei</option>
            <option value="core">structura și camerele</option>
          </select>
        </label>
      )}
      <h4>Înălțimi</h4>
      {data.model.levels.map((l) => (
        <Field key={l.id} label={`${l.name}, între pardoseli`} unit="m" step={0.05} value={l.height} disabled={busy} onApply={(value) => onEdit([{ op: 'setStoreyHeight', levelId: l.id, value }])} />
      ))}
      {field('slab', 'Planșeu')}
      {field('plinth', 'Soclu', 'cm', 5)}
      <h4>Acoperiș</h4>
      <RoofType model={data.model} busy={busy} onEdit={onEdit} />
      {isFlat(data.model) ? field('parapet', 'Înălțime atic', 'cm', 5) : <>{field('roofPitch', 'Pantă', '°')}{field('eaves', 'Streașină', 'cm', 5)}</>}
      {data.model.site && <><h4>Amplasare</h4>{field('setbackFront', 'Retragere față de stradă', 'm', 0.5)}</>}
      {data.project.variants.length > 1 && (
        <>
          <h4>Compartimentări propuse</h4>
          <div className="at-row">
            {data.project.variants.map((v, i) => <button key={v.index} type="button" disabled={busy} onClick={() => onVariant(v.index)}>Varianta {i + 1}</button>)}
          </div>
          <small>O altă variantă păstrează parametrii și renunță la ajustările de goluri. Poți reveni cu Undo.</small>
        </>
      )}
    </section>
  );
}

const LIVED = /^(living|kitchen|bedroom|office)\d*$/;

function Choice({ label, value, options, empty, busy, onChange }) {
  return (
    <label className="at-select">{label}
      <select value={value || ''} disabled={busy} onChange={(e) => onChange(e.target.value)}>
        {empty && <option value="">{empty}</option>}
        {options.map(([k, name]) => <option key={k} value={k}>{name}</option>)}
      </select>
    </label>
  );
}

/** Conceptul arhitectural: ideea și alegerile ei. Fiecare schimbare trece numai prin motor, fără AI și fără credite. */
export function ConceptPanel({ data, busy, onEdit, onClose }) {
  const { model, places, vocabulary: words } = data;
  const d = model.design, entrance = d?.wanted.entrance, flights = d?.entrance.steps;
  if (!words) return <section className="at-drawer" aria-label="Concept"><h3>Concept <Close onClose={onClose} /></h3><p>Conceptul nu este disponibil pentru acest proiect.</p></section>;
  const materials = words.materials.map((m) => [m.id, m.name]);
  const names = (list) => Object.entries(list).map(([k, v]) => [k, v.replace(/^./, (c) => c.toUpperCase())]);
  const zones = Object.entries(words.zones).filter(([k]) => k !== 'upper' || model.levels.length > 1);
  // zonele cu finisaje proprii; frontonul, învelitoarea și scurgerile depind de tipul acoperișului
  const fits = (zone) => ({ gable: model.roof.type === 'două ape', roof: model.roof.type !== 'terasă', drainage: model.roof.type !== 'terasă' })[zone] ?? true;
  const exterior = Object.entries(words.exterior || {}).filter(([zone]) => fits(zone));
  const rooms = isSketch(model) ? model.rooms.filter((r) => r.category === 'locuit' || ['kitchen', 'office'].includes(r.type)).map((r) => ({ key: r.key, level: r.levelId, type: r.type }))
    : places.filter((p) => LIVED.test(p.key)).map((p) => ({ ...p, type: p.key.replace(/\d+$/, '') }));
  const roomName = (key) => model.rooms.find((r) => r.key === key)?.name || key;
  const send = (op) => onEdit([op]);
  const check = (label, checked, op) => (
    <label className="at-check"><input type="checkbox" checked={!!checked} disabled={busy} onChange={(e) => send(op(e.target.checked))} />{label}</label>
  );
  return (
    <section className="at-drawer" aria-label="Concept">
      <h3>Concept <Close onClose={onClose} /></h3>
      {d?.style && <h4>{d.style}</h4>}
      <p>{d?.text || 'Proiectul nu are încă un concept scris. Poți alege mai jos materialele și elementele sau poți cere în chat un concept nou.'}</p>
      {d?.refused.length > 0 && (
        <div className="at-info">
          <strong>Nu s-a putut genera</strong>
          {d.refused.map((x) => <div key={x.key}>{x.text}: {x.reason}</div>)}
        </div>
      )}
      <h4>Materiale</h4>
      {zones.map(([zone, name]) => (
        <Choice key={zone} label={name} value={d?.materials[zone]} options={materials} empty="finisaj obișnuit" busy={busy} onChange={(material) => send({ op: 'setMaterial', zone, material })} />
      ))}
      {(d?.accents || []).map((a) => (
        <Choice key={`${a.kind}-${a.room || a.level}`} label={a.kind === 'field' ? `Accent la ${roomName(a.room)}` : `Bandă la ${model.levels.find((l) => l.id === a.level)?.name.toLowerCase() || a.level}`}
          value={a.material} options={materials} empty="fără accent" busy={busy} onChange={(material) => send({ ...a, op: 'setAccent', material })} />
      ))}
      {exterior.length > 0 && <h4>Acoperiș și ferestre</h4>}
      {exterior.map(([zone, { name, options }]) => (
        <Choice key={zone} label={name} value={d?.materials[zone]} options={options.map((o) => [o.id, o.name])} empty={zone === 'shutters' ? 'fără obloane' : 'finisaj obișnuit'} busy={busy} onChange={(material) => send({ op: 'setMaterial', zone, material })} />
      ))}
      <h4>Intrare</h4>
      {check(flights ? `Trepte și podest: ${flights.risers} × ${fmt(flights.riser * 100, 1)} cm` : 'Trepte și podest', entrance?.steps, (value) => ({ op: 'setSteps', value }))}
      <Choice label="Copertină" value={entrance?.canopy?.type} options={names(words.canopies)} empty="fără copertină" busy={busy} onChange={(type) => send({ op: 'setCanopy', type })} />
      {entrance?.canopy && <Field label="Adâncimea copertinei" value={entrance.canopy.depth} step={10} disabled={busy} onApply={(depth) => send({ op: 'setCanopy', type: entrance.canopy.type, depth })} />}
      {check('Intrare retrasă', entrance?.recess, (on) => ({ op: 'setRecess', value: on ? 0.8 : 0 }))}
      {entrance?.recess > 0 && <Field label="Adâncimea retragerii" value={entrance.recess} step={10} disabled={busy} onApply={(value) => send({ op: 'setRecess', value })} />}
      <h4>Balcoane și loggii</h4>
      {rooms.map((room) => {
        const b = d?.wanted.balconies.find((x) => x.room === room.key);
        const kinds = [...(room.level === 'P' ? [] : [['balcony', 'Balcon în consolă']]), ['loggia', 'Loggie retrasă']];
        return (
          <div key={room.key}>
            <Choice label={roomName(room.key)} value={b?.kind} options={kinds} empty="fără" busy={busy} onChange={(kind) => send({ op: 'setBalcony', room: room.key, kind })} />
            {b && <Field label="Adâncime" value={b.depth} step={10} disabled={busy} onApply={(depth) => send({ op: 'setBalcony', room: room.key, kind: b.kind, depth })} />}
            {b && <Choice label="Balustradă" value={b.railing} options={names(words.railings)} busy={busy} onChange={(railing) => send({ op: 'setBalcony', room: room.key, kind: b.kind, railing })} />}
          </div>
        );
      })}
      <h4>Ferestre</h4>
      {model.levels.length > 1 && check('Aliniate pe verticală', d?.windows.align, (value) => ({ op: 'setWindows', property: 'align', value }))}
      {[['living', 'Living'], ['kitchen', 'Bucătărie'], ['bedroom', 'Dormitoare'], ['office', 'Birou']].filter(([type]) => rooms.some((r) => r.type === type)).map(([type, name]) => (
        <Choice key={type} label={`Proporție, ${name.toLowerCase()}`} value={d?.windows.proportions[type]} options={names(words.shapes)} empty="obișnuită" busy={busy} onChange={(value) => send({ op: 'setWindows', property: 'shape', roomType: type, value })} />
      ))}
      <p className="at-info">Alegerile făcute aici rămân fixate când ceri în chat un concept nou. Modificările nu consumă credite. Consolele, balustradele și placajele sunt propuneri și cer proiect de specialitate.</p>
    </section>
  );
}

export function VersionsPanel({ project, busy, onRestore, onClose }) {
  return (
    <section className="at-drawer" aria-label="Versiuni">
      <h3>Versiuni <Close onClose={onClose} /></h3>
      <ol className="at-versions">
        {[...project.revisions].reverse().map((r) => (
          <li key={r.n}>
            <button type="button" disabled={busy || r.n === project.head} aria-current={r.n === project.head ? 'true' : undefined} onClick={() => onRestore(r.n)}>
              <strong>Versiunea {r.n}{r.n === project.head ? ' · deschisă' : ''}</strong>
              <span>{r.label}</span>
              <small>{new Date(r.created_at).toLocaleString('ro-RO', { dateStyle: 'medium', timeStyle: 'short' })}{r.parent && r.parent !== r.n - 1 ? ` · pornită din versiunea ${r.parent}` : ''}</small>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

const WALLS = { exterior: 'Perete exterior', bearing: 'Perete interior portant propus', partition: 'Perete despărțitor' };
const OPENINGS = { window: 'Fereastră', french: 'Ușă-fereastră', entrance: 'Ușă de intrare', door: 'Ușă interioară', lift: 'Ușă de lift', passage: 'Gol de trecere', recess: 'Gol în fațadă' };

const SIDES = { N: 'nord', S: 'sud', E: 'est', V: 'vest' };

/** Poziția cerută pentru o încăpere din temă. Motorul reface compartimentarea sau explică de ce nu se poate. */
function Placement({ place, places, model, busy, onPlace }) {
  const name = (p) => model.rooms.find((r) => r.id === p.id)?.name || p.key;
  const others = places.filter((p) => p.level === place.level && p.key !== place.key);
  const set = (change) => onPlace({ room: place.key, side: place.side, near: place.near, ...change });
  return (
    <>
      <label className="at-select">Latură
        <select value={place.side} disabled={busy} onChange={(e) => set({ side: e.target.value })}>
          <option value="">oricare</option>
          {Object.entries(SIDES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="at-select">Lângă
        <select value={place.near} disabled={busy} onChange={(e) => set({ near: e.target.value })}>
          <option value="">niciuna</option>
          {place.near && !others.some((p) => p.key === place.near) && <option value={place.near}>cerința din temă</option>}
          {others.map((p) => <option key={p.key} value={p.key}>{name(p)}</option>)}
        </select>
      </label>
      <small>Se reface compartimentarea, fără credite. Poți reveni cu Undo.</small>
    </>
  );
}

export function Inspector({ id, model, places = [], busy, onEdit, onPlace, onClose }) {
  const find = (list) => (model[list] || []).find((x) => x.id === id);
  const opening = find('openings'), wall = find('walls'), room = find('rooms'), insulation = find('insulation');
  const material = (x) => model.materials.find((m) => m.id === x)?.name;
  let title, body;
  if (opening?.kind === 'recess') {
    title = id.endsWith('-IR') ? 'Intrare retrasă' : 'Loggie';
    body = <p>Se modifică din fila Concept.</p>;
  } else if (/^(BC|EX)-/.test(id) || /^(PD-)?(LG-|IR)/.test(id)) {
    title = id.startsWith('BC') ? 'Balcon' : id === 'EX-COPERTINA' ? 'Copertină' : id.startsWith('EX') ? 'Trepte și podest' : id.includes('LG-') ? 'Loggie' : 'Intrare retrasă';
    body = <p>Propunere, necesită dimensionare. Se modifică din fila Concept.</p>;
  } else if (opening) {
    const set = (key) => (value) => onEdit([{ op: 'setOpening', openingId: id, [key]: value }]);
    title = [opening.mark, OPENINGS[opening.kind]].filter(Boolean).join(' · ');
    body = (
      <>
        <p>{model.rooms.find((r) => r.id === opening.roomId)?.name}</p>
        <Field label="Lățime" value={opening.width} step={5} disabled={busy} onApply={set('width')} />
        <Field label="Înălțime" value={opening.height} step={5} disabled={busy} onApply={set('height')} />
        {['window', 'french'].includes(opening.kind) && <Field label="Parapet" value={opening.sill} step={5} disabled={busy} onApply={set('sill')} />}
        <Field label="Poziția axului pe perete" value={opening.center} step={5} disabled={busy} onApply={set('center')} />
      </>
    );
  } else if (wall) {
    title = WALLS[wall.kind];
    const directions = wall.axis === 'x' ? ['vest', 'est'] : ['sud', 'nord'];
    body = (
      <>
        <p>{wall.layers.map((l) => `${material(l.materialId)} ${fmt(l.thickness * 100, 1)} cm`).join(' + ')}</p>
        <Field label="Grosimea zidăriei" value={wall.layers.at(-1).thickness} disabled={busy} onApply={(value) => onEdit([{ op: 'setWallThickness', wallId: id, value }])} />
        {wall.kind !== 'exterior' && (
          <>
            <div className="at-row">
              <span>Mută 10 cm spre</span>
              {directions.map((name, i) => <button key={name} type="button" disabled={busy} onClick={() => onEdit([{ op: 'moveWall', wallId: id, delta: i ? 0.1 : -0.1 }])}>{name}</button>)}
            </div>
            <small>Pereții aflați pe aceeași linie se mută împreună.</small>
          </>
        )}
      </>
    );
  } else if (insulation) {
    title = insulation.wallId ? 'Termosistem' : 'Termoizolație';
    body = <Field label="Grosime pe pereții exteriori" value={model.parameters.insulation} disabled={busy} onApply={(value) => onEdit([{ op: 'setParameter', key: 'insulation', value }])} />;
  } else if (room) {
    title = `${room.number} ${room.name}`;
    const place = places.find((p) => p.id === id);
    body = (
      <>
        <p>{fmt(room.area)} m² · {room.finish}</p>
        {place && <Placement place={place} places={places} model={model} busy={busy} onPlace={onPlace} />}
      </>
    );
  } else if (/^(AC|CP|CC|PC|PO|CS)-/.test(id)) {
    title = isFlat(model) ? 'Terasă' : id.startsWith('AC') ? 'Învelitoare' : id.startsWith('CC') ? 'Căprior de colț propus' : 'Șarpantă propusă';
    body = isFlat(model) ? (
      <>
        <Field label="Înălțime atic" value={model.parameters.parapet} step={5} disabled={busy} onApply={(value) => onEdit([{ op: 'setParameter', key: 'parapet', value }])} />
        <small>Straturile terasei sunt schematice și necesită proiect de specialitate.</small>
      </>
    ) : (
      <>
        <Field label="Panta" unit="°" value={model.parameters.roofPitch} disabled={busy} onApply={(value) => onEdit([{ op: 'setParameter', key: 'roofPitch', value }])} />
        <small>Necesită dimensionare de specialitate.</small>
      </>
    );
  } else {
    const item = ['columns', 'beams', 'slabs', 'foundations', 'furniture', 'stairs', 'axes', 'dimensions'].map(find).find(Boolean);
    title = item?.name || item?.role || 'Element';
    if (item?.risers) body = <p>{item.risers} × {fmt(item.riser * 100, 1)} / {fmt(item.going * 100, 1)} cm</p>;
    else if (item?.values) body = <p>{item.values.map((v) => fmt(v, 3)).join(' + ')} m</p>;
    else body = <p>{[material(item?.materialId), item?.status].filter(Boolean).join(' · ') || 'Element derivat din model.'}</p>;
  }
  return <section className="at-inspector" aria-label="Element selectat"><h3>{title} <Close onClose={onClose} /></h3>{body}<code>{id}</code></section>;
}

export function ChecksPanel({ validation, onElement }) {
  const [filter, setFilter] = useState(null);
  const byId = Object.fromEntries(validation.checks.map((c) => [c.id, c]));
  return (
    <div className="at-scroll">
      <h3>Cele {validation.rules.length} de reguli UrbAI</h3>
      <p>{validation.disclaimer} „Analiză manuală” înseamnă că verificările automate nu acoperă toată regula.</p>
      <div className="at-row">
        {Object.entries(STATUS).map(([k, name]) => (
          <button key={k} type="button" className={`at-tag at-${k}`} aria-pressed={filter === k} onClick={() => setFilter(filter === k ? null : k)}>{name} {validation.counts[k]}</button>
        ))}
      </div>
      {validation.rules.filter((r) => !filter || r.status === filter).map((r) => (
        <details key={r.id} className="at-rule" open={['error', 'warning'].includes(r.status)}>
          <summary><span className={`at-tag at-${r.status}`}>{STATUS[r.status]}</span><strong>{r.id} {r.label}</strong></summary>
          <p>{r.text}</p>
          {r.note && <p><em>{r.note}</em></p>}
          <ul>
            {r.checks.map((id) => byId[id]).map((c) => (
              <li key={c.id}>
                <span className={`at-dot at-${c.status}`} title={CHECK_STATUS[c.status]} />
                <span>
                  <span className="at-sr">{CHECK_STATUS[c.status]}: </span>{c.message}{c.ua3?.length > 0 && <small> ({c.ua3.join(', ')})</small>}
                  {c.elements.filter((e) => /^(W|F|D|R)-/.test(e)).slice(0, 6).map((e) => <button key={e} type="button" onClick={() => onElement(e)}>{e}</button>)}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}

const FILES = [
  ['pdf', 'PDF, toate planșele', 'O pagină pentru fiecare planșă, la scara standard înscrisă. Fără cartuș.'],
  ['dxf', 'DXF, toate planșele', 'AutoCAD R2010, unități în metri, scara 1:1 în spațiul model, cote native, straturi separate.'],
  ['ifc', 'IFC4', 'Pereți, izolații, structură propusă, scară, acoperiș și încăperi clasificate. Golurile sunt decupate în geometrie, nu ca IfcOpeningElement. Fără armături și instalații.'],
  ['glb', 'GLB, model 3D', 'Volume cu materiale simple, pentru vizualizare. Nu conține date de calcul.'],
];

export function ExportPanel({ data, onDownload, busy, wanted }) {
  return (
    <div className="at-scroll">
      <h3>Export, versiunea {data.project.head}</h3>
      <p>Toate fișierele pornesc din același model. Studiu de compartimentare, nu documentație DTAC sau PTh.</p>
      <div className="at-files">
        {FILES.map(([f, name, text]) => (
          <button key={f} type="button" disabled={busy} className={wanted === f ? 'at-wanted' : ''} onClick={() => onDownload(f)}><strong>{name}</strong><span>{text}</span></button>
        ))}
      </div>
      <h4>Planșe separate</h4>
      <table>
        <thead><tr><th>Planșă</th><th>Scară</th><th>Fișier</th></tr></thead>
        <tbody>
          {data.views.map((v) => (
            <tr key={v.id}>
              <td>{v.title}</td><td>1:{v.scale}</td>
              <td><div className="at-row">{['pdf', 'dxf'].map((f) => <button key={f} type="button" disabled={busy} aria-label={`${v.title}, ${f.toUpperCase()}`} onClick={() => onDownload(f, v)}>{f.toUpperCase()}</button>)}</div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
