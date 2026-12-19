import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react';

/** Planșă SVG interactivă: zoom la cursor, deplasare, straturi, selecție. Cadrul se păstrează între vederi de același tip (R019). */
export default function Plan({ view, frames, hidden, selected, onSelect, control }) {
  const host = useRef(null);
  const drag = useRef(new Map());
  const moved = useRef(false);
  const pinch = useRef(0);
  const key = view.kind === 'plan' || view.kind === 'facade' ? view.kind : view.id;

  // obiect stabil: React 19 rescrie conținutul când primește alt obiect, chiar cu același text, și ar pierde zoomul, straturile și selecția
  const content = useMemo(() => ({ __html: view.svg }), [view.svg]);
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

  // cadrul unui detaliu: conturul tuturor formelor cu același identificator
  const focus = (id) => {
    const boxes = [...svg().querySelectorAll(`path[data-id="${CSS.escape(id)}"]`)].map((n) => n.getBBox());
    if (!boxes.length) return;
    const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y));
    const w = Math.max(...boxes.map((b) => b.x + b.width)) - x, h = Math.max(...boxes.map((b) => b.y + b.height)) - y;
    const base = home(), m = 12, W = Math.max(w + 2 * m, ((h + 2 * m) * base[2]) / base[3], base[2] / 6), H = (W * base[3]) / base[2];
    frames.current[key] = [x + w / 2 - W / 2, y + h / 2 - H / 2, W, H];
    apply(frames.current[key]);
  };
  useImperativeHandle(control, () => ({ zoom, fit, focus }));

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
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={click} dangerouslySetInnerHTML={content} />
    </div>
  );
}
