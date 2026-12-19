import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { exportBlob } from './api';

const ROOF = ['roof', 'rafter', 'purlin', 'post'];
const isRoof = (d) => ROOF.includes(d.category) || d.id === 'T-POD' || String(d.id).startsWith('W-POD');

export default function Model3D({ project, levels, terrain, selected, onSelect }) {
  const host = useRef(null), world = useRef(null), choose = useRef(onSelect);
  const [status, setStatus] = useState('Se încarcă modelul 3D…');
  const [off, setOff] = useState([]);
  const [loaded, setLoaded] = useState(0);
  useEffect(() => { choose.current = onSelect; }, [onSelect]);

  useEffect(() => {
    const el = host.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      queueMicrotask(() => setStatus('Browserul nu poate afișa modelul 3D (WebGL indisponibil).'));
      return undefined;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    el.append(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e9eff1');
    const sun = new THREE.DirectionalLight('#fff4e0', 2.4);
    sun.position.set(9, 16, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 60 });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshLambertMaterial({ color: '#cdd8c0' }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(new THREE.HemisphereLight('#ffffff', '#b7b09f', 1.6), sun, ground);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
    camera.position.set(14, 10, 18);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 3, 0);
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.enableDamping = true;
    controls.maxDistance = 70;
    // se desenează numai când se schimbă ceva: camera, geometria, selecția sau vizibilitatea
    let queued = 0;
    const draw = () => {
      queued ||= requestAnimationFrame(() => {
        queued = 0;
        controls.update();
        renderer.render(scene, camera);
      });
    };
    controls.addEventListener('change', draw);
    const size = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      draw();
    };
    const observer = new ResizeObserver(size);
    observer.observe(el);
    let start = null;
    const down = (e) => { start = [e.clientX, e.clientY]; };
    const up = (e) => {
      if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 4 || !world.current?.root) return;
      const r = renderer.domElement.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
      const hit = ray.intersectObject(world.current.root, true).find((h) => h.object.visible);
      choose.current(hit?.object.userData.id || null);
    };
    renderer.domElement.addEventListener('pointerdown', down);
    renderer.domElement.addEventListener('pointerup', up);
    world.current = { scene, ground, root: null, redraw: () => { renderer.shadowMap.needsUpdate = true; draw(); } };
    return () => {
      observer.disconnect();
      cancelAnimationFrame(queued);
      controls.dispose();
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
      renderer.dispose();
      renderer.domElement.remove();
      world.current = null;
    };
  }, []);

  // la fiecare versiune nouă se schimbă numai geometria; camera rămâne pe loc
  useEffect(() => {
    const w = world.current;
    if (!w) return undefined;
    const ctrl = new AbortController();
    (async () => {
      try {
        const data = await (await exportBlob(project.id, 'glb', null, ctrl.signal)).arrayBuffer();
        const { scene: root } = await new GLTFLoader().parseAsync(data, '');
        if (ctrl.signal.aborted || !world.current) return;
        root.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.castShadow = !o.material.transparent; o.receiveShadow = true; } });
        if (w.root) { w.scene.remove(w.root); w.root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
        w.root = root;
        w.scene.add(root);
        setStatus('');
        setLoaded((n) => n + 1);
      } catch (e) {
        if (!ctrl.signal.aborted) setStatus(e.message);
      }
    })();
    return () => ctrl.abort();
  }, [project.id, project.head]);

  useEffect(() => {
    const w = world.current;
    if (!w?.root) return;
    w.root.traverse((o) => {
      if (!o.isMesh) return;
      const d = o.userData;
      o.visible = !(isRoof(d) ? off.includes('roof') : off.includes(d.level)) && !(off.includes('insulation') && d.category === 'insulation');
      o.material.emissive?.set(d.id === selected ? '#d9822b' : '#000000');
    });
    w.ground.position.y = terrain;
    w.redraw();
  }, [off, selected, loaded, terrain]);

  const toggle = (k) => setOff((list) => (list.includes(k) ? list.filter((x) => x !== k) : [...list, k]));
  const parts = [['roof', 'Acoperiș'], ...[...levels].reverse().map((l) => [l.id, l.name]), ['insulation', 'Termoizolație']];
  return (
    <div className="at-plan">
      {/* canvasul este adăugat de three.js: React nu are copii în acest element */}
      <div ref={host} className="at-3d" />
      {status && <p role="status" className="at-3d-status">{status}</p>}
      <div className="at-zoom at-parts">{parts.map(([k, name]) => <button key={k} type="button" aria-pressed={!off.includes(k)} onClick={() => toggle(k)}>{name}</button>)}</div>
    </div>
  );
}
