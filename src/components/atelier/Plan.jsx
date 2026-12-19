import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

/** Planșă SVG interactivă: zoom la cursor, deplasare, straturi, selecție. Cadrul se păstrează între vederi de același tip (R019). */
export default function Plan({ view, frames, hidden, selected, onSelect }) {
  const host = useRef(null);
  const drag = useRef(new Map());
  const moved = useRef(false);
  const pinch = useRef(0);
  const key = view.kind === 'plan' || view.kind === 'facade' ? view.kind : view.id;

  const svg = () => host.current?.querySelector('svg');
  const home = () => svg().dataset.home.split(' ').map(Number);
  const apply = useCallback((box) => { svg()?.setAttribute('viewBox', box.join(' ')); }, []);

  useLayoutEffect(() => {
    const el = svg();
    el.dataset.home = el.getAttribute('viewBox');
    el.setAttribute('width', '100%');
    el.setAttribute('height', '100%');
    if (frames.current[key]) apply(frames.current[key]);
  }, [view.svg, key, frames, apply]);

  useEffect(() => {
    const el = svg();
    el.querySelectorAll('.at-selected').forEach((n) => n.classList.remove('at-selected'));
    if (selected) el.querySelectorAll(`[data-id="${CSS.escape(selected)}"]`).forEach((n) => n.classList.add('at-selected'));
  }, [selected, view.svg]);

  useEffect(() => {
    svg().querySelectorAll('[data-layer]').forEach((n) => { n.style.display = hidden.includes(n.dataset.layer) ? 'none' : ''; });
  }, [hidden, view.svg]);

  const current = () => frames.current[key] || home();
  const zoom = useCallback((factor, cx, cy) => {
    const el = svg(), [x, y, w, h] = current(), base = home();
    const next = Math.min(base[2] * 1.5, Math.max(base[2] / 40, w / factor));
    const k = next / w;
    const m = el.getScreenCTM().inverse();
    const r = el.getBoundingClientRect();
    const p = new DOMPoint(cx ?? r.left + r.width / 2, cy ?? r.top + r.height / 2).matrixTransform(m);
    frames.current[key] = [p.x - (p.x - x) * k, p.y - (p.y - y) * k, next, h * k];
    apply(frames.current[key]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, apply]);
  const fit = () => { delete frames.current[key]; apply(home()); };

  useEffect(() => {
    const el = host.current;
    const wheel = (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), e.clientX, e.clientY); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [zoom]);

  const spread = () => { const [a, b] = [...drag.current.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const down = (e) => {
    if (e.button > 1) return;
    drag.current.set(e.pointerId, [e.clientX, e.clientY]);
    moved.current = false;
    if (drag.current.size === 2) pinch.current = spread();
  };
  const move = (e) => {
    const last = drag.current.get(e.pointerId);
    if (!last) return;
    if (drag.current.size === 2) {
      drag.current.set(e.pointerId, [e.clientX, e.clientY]);
      const [a, b] = [...drag.current.values()], now = spread();
      if (pinch.current) zoom(now / pinch.current, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      pinch.current = now;
      moved.current = true;
      return;
    }
    const dx = e.clientX - last[0], dy = e.clientY - last[1];
    if (!moved.current && Math.hypot(dx, dy) < 4) return;
    if (!moved.current) { moved.current = true; host.current.setPointerCapture(e.pointerId); }
    const k = svg().getScreenCTM().a, [x, y, w, h] = current();
    frames.current[key] = [x - dx / k, y - dy / k, w, h];
    apply(frames.current[key]);
    drag.current.set(e.pointerId, [e.clientX, e.clientY]);
  };
  const up = (e) => { drag.current.delete(e.pointerId); pinch.current = 0; };
  const click = (e) => { if (!moved.current) onSelect(e.target.closest('[data-id]')?.dataset.id || null); };
  const keys = (e) => {
    if (e.key === '+' || e.key === '=') zoom(1.3);
    else if (e.key === '-') zoom(1 / 1.3);
    else if (e.key === '0') fit();
    else return;
    e.preventDefault();
  };

  return (
    <div className="at-plan">
      <div ref={host} className="at-sheet" role="img" aria-label={`${view.title}, scara 1:${view.scale}`} tabIndex={0} onKeyDown={keys}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={click} dangerouslySetInnerHTML={{ __html: view.svg }} />
      <div className="at-zoom">
        <button type="button" onClick={() => zoom(1.4)} aria-label="Mărește">+</button>
        <button type="button" onClick={() => zoom(1 / 1.4)} aria-label="Micșorează">−</button>
        <button type="button" onClick={fit}>Încadrare</button>
      </div>
    </div>
  );
}
