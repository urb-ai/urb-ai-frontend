import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { exportBlob } from './api';

// direcția camerei: x spre est, z spre sud
const VIEWS = { SE: [0.62, 0.42, 1], NV: [-0.62, 0.42, -1], Sud: [0, 0.12, 1], Nord: [0, 0.12, -1], Vest: [-1, 0.12, 0], Est: [1, 0.12, 0] };
// rândurile de țiglă sunt calculate din geometrie, fără imagini
const pattern = (shade) => (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;\nvarying vec3 vSide;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;\nvSide = normal;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;\nvarying vec3 vSide;')
    .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb *= ${shade};`);
};
const courses = (step) => pattern(`mix(0.72, 1.08, smoothstep(0.0, 0.3, fract(vLocal.y / ${step})))`);
// falțurile tablei coboară pe linia pantei
const seams = pattern('mix(0.7, 1.05, smoothstep(0.0, 0.08, fract((abs(vSide.x) > abs(vSide.z) ? vLocal.z : vLocal.x) / 0.5)))');
const COVERS = [[/^(tile$|tigla-ceramica)/, courses('0.2'), 'rows'], [/^tigla-plana/, courses('0.26'), 'flat'], [/^sindrila/, courses('0.11'), 'shingle'], [/^tabla-faltuita/, seams, 'seams']];

const ROOF = ['roof', 'rafter', 'purlin', 'post', 'gutter', 'downspout'];
const isRoof = (d) => ROOF.includes(d.category) || d.id === 'T-POD' || String(d.id).startsWith('W-POD');

export default function Model3D({ project, levels, terrain, size: [width, depth, height], selected, onSelect, control }) {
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
    scene.background = new THREE.Color('#edf3f3');
    scene.fog = new THREE.Fog('#edf3f3', 42, 85);
    const sun = new THREE.DirectionalLight('#fff4e0', 2.4);
    sun.position.set(9, 16, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 60 });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshLambertMaterial({ color: '#dbe3da' }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(new THREE.HemisphereLight('#ffffff', '#b7b09f', 1.6), sun, ground);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.enableDamping = true;
    controls.maxDistance = 42;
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
    world.current = { scene, sun, ground, camera, controls, draw, root: null, redraw: () => { renderer.shadowMap.needsUpdate = true; draw(); } };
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

  const look = (name = 'SE') => {
    const w = world.current;
    if (!w) return;
    w.controls.target.set(0, (height + terrain) / 2, 0);
    // sfera care cuprinde casa încape în cadru, oricare ar fi proporția panoului
    const { clientWidth, clientHeight } = host.current;
    const radius = Math.hypot(width + 0.6, depth + 1, height - terrain) / 2;
    // clădirile înalte au nevoie de o cameră mai depărtată și de umbre pe o suprafață mai mare
    const far = Math.max(1, radius / 10);
    w.controls.maxDistance = 42 * far;
    Object.assign(w.scene.fog, { near: 42 * far, far: 85 * far });
    w.ground.scale.setScalar(far);
    w.camera.far = 300 * far;
    w.camera.updateProjectionMatrix();
    Object.assign(w.sun.shadow.camera, { left: -16 * far, right: 16 * far, top: 16 * far, bottom: -16 * far, far: 60 * far });
    w.sun.position.set(9, 16, 12).multiplyScalar(far);
    w.sun.shadow.camera.updateProjectionMatrix();
    const distance = (0.94 * radius) / Math.sin(THREE.MathUtils.degToRad(20)) / Math.min(1, clientWidth / clientHeight || 1);
    w.camera.position.copy(w.controls.target).add(new THREE.Vector3(...VIEWS[name]).normalize().multiplyScalar(Math.min(distance, w.controls.maxDistance)));
    w.controls.update();
    w.draw();
  };
  const zoom = (f) => {
    const w = world.current;
    if (!w) return;
    w.camera.position.sub(w.controls.target).multiplyScalar(1 / f).clampLength(4, w.controls.maxDistance).add(w.controls.target);
    w.controls.update();
    w.draw();
  };
  useImperativeHandle(control, () => ({ look, zoom, fit: () => look('SE') }));
  // cadrul inițial; la modificări camera rămâne pe loc
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { look('SE'); }, []);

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
        root.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); Object.assign(o.material, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); o.castShadow = !o.material.transparent; o.receiveShadow = true; } });
        const meshes = [];
        root.traverse((o) => { if (o.isMesh) meshes.push(o); });
        for (const o of meshes) {
          const cover = o.userData.category === 'roof' && COVERS.find(([name]) => name.test(o.userData.material));
          if (cover) { o.material.onBeforeCompile = cover[1]; o.material.customProgramCacheKey = () => cover[2]; }
          const lines = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), new THREE.LineBasicMaterial({ color: '#2d3b3f', transparent: true, opacity: 0.38 }));
          lines.raycast = () => {}; // muchiile nu se selectează
          o.add(lines);
        }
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
    <>
    <div className="at-plan">
      {/* canvasul este adăugat de three.js: React nu are copii în acest element */}
      <div ref={host} className="at-3d" />
      {status && <p role="status" className="at-3d-status">{status}</p>}
    </div>
    <footer className="at-foot">
      <strong>Model 3D</strong>
      <div>{parts.map(([k, name]) => <label key={k}><input type="checkbox" checked={!off.includes(k)} onChange={() => toggle(k)} />{name}</label>)}</div>
      <span>Trage pentru rotire</span>
    </footer>
    </>
  );
}
