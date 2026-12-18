// Piezas 3D de barbería hechas con geometría procedimental (sin modelos externos):
// poste de barbero, tijeras, navaja, peine y tarjetas de cita.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export { THREE, RoundedBoxGeometry };

export function makeRenderer(canvas: HTMLCanvasElement, opts: { shadows?: boolean } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  if (opts.shadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  return renderer;
}

export function studioEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  pmrem.dispose();
  return env;
}

export const chrome = () => new THREE.MeshStandardMaterial({ color: '#e6e9ee', metalness: 1, roughness: 0.16 });

/** Textura de rayas diagonales que encaja sin cortes: enrollada en un cilindro da la espiral del poste. */
export function stripeTexture(pattern: string[], stripe = 32) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d')!;
  let i = 0;
  for (let x = -size * 2; x < size * 2; x += stripe, i++) {
    g.fillStyle = pattern[((i % pattern.length) + pattern.length) % pattern.length];
    g.beginPath();
    g.moveTo(x, 0); g.lineTo(x + stripe + 0.6, 0);
    g.lineTo(x + stripe + 0.6 + size, size); g.lineTo(x + size, size);
    g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Poste de barbero: rayas animadas dentro de un tubo de cristal con remates cromados. */
export function makePole(pattern: string[], opts: { height?: number; glassTint?: string } = {}) {
  const h = opts.height ?? 2.6;
  const group = new THREE.Group();
  const tex = stripeTexture(pattern);
  tex.repeat.set(1, h / 1.3);
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, h, 64, 1, true),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32, metalness: 0.05 }),
  );
  group.add(core);
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.49, 0.49, h, 64, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: opts.glassTint ?? '#ffffff', transparent: true, opacity: 0.1, roughness: 0.04,
      metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.FrontSide, depthWrite: false,
    }),
  );
  group.add(glass);
  const m = chrome();
  const ringGeo = new THREE.CylinderGeometry(0.57, 0.57, 0.16, 64);
  const top = new THREE.Mesh(ringGeo, m); top.position.y = h / 2 + 0.08; group.add(top);
  const bottom = new THREE.Mesh(ringGeo, m); bottom.position.y = -h / 2 - 0.08; group.add(bottom);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.5, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), m);
  dome.position.y = h / 2 + 0.16; group.add(dome);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), m);
  finial.position.y = h / 2 + 0.72; group.add(finial);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.2, 16), m);
  neck.position.y = h / 2 + 0.6; group.add(neck);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.6, 0.34, 64), m);
  base.position.y = -h / 2 - 0.33; group.add(base);
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; } });
  glass.castShadow = false;
  return { group, tick: (dt: number) => { tex.offset.y -= dt * 0.22; } };
}

/** Tijeras de barbero con hojas cromadas y anillas de color; snip(t) abre y cierra. */
export function makeScissors(ringColor: string) {
  const group = new THREE.Group();
  const bladeMat = chrome();
  const ringMat = new THREE.MeshStandardMaterial({ color: ringColor, metalness: 0.35, roughness: 0.28 });
  const halves: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const half = new THREE.Group();
    const sh = new THREE.Shape();
    sh.moveTo(-0.78, 0.3 * s);
    sh.lineTo(-0.12, 0.085 * s);
    sh.quadraticCurveTo(0.75, 0.11 * s, 1.78, 0.004 * s);
    sh.quadraticCurveTo(0.8, -0.02 * s, -0.08, -0.07 * s);
    sh.lineTo(-0.7, 0.19 * s);
    sh.closePath();
    const blade = new THREE.Mesh(
      new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 24 }),
      bladeMat,
    );
    blade.position.z = s > 0 ? 0.012 : -0.06;
    half.add(blade);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 18, 48), ringMat);
    ring.position.set(-0.98, 0.34 * s, blade.position.z + 0.02);
    ring.scale.set(1.15, 0.9, 1);
    half.add(ring);
    if (s > 0) {
      const tang = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 12, 24, Math.PI * 1.2), ringMat);
      tang.position.set(-1.28, 0.62, ring.position.z);
      tang.rotation.z = Math.PI * 0.6;
      half.add(tang);
    }
    group.add(half);
    halves.push(half);
  }
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 24), bladeMat);
  screw.rotation.x = Math.PI / 2;
  group.add(screw);
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return {
    group,
    snip: (open: number) => {
      const a = 0.03 + open * 0.34;
      halves[0].rotation.z = a;
      halves[1].rotation.z = -a;
    },
  };
}

/** Navaja de afeitar abierta. */
export function makeRazor(handleColor: string) {
  const group = new THREE.Group();
  const hs = new THREE.Shape();
  hs.moveTo(0, -0.1); hs.lineTo(1.9, -0.13);
  hs.quadraticCurveTo(2.08, 0, 1.9, 0.13);
  hs.lineTo(0, 0.1); hs.quadraticCurveTo(-0.12, 0, 0, -0.1);
  const handle = new THREE.Mesh(
    new THREE.ExtrudeGeometry(hs, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 20 }),
    new THREE.MeshStandardMaterial({ color: handleColor, metalness: 0.2, roughness: 0.35 }),
  );
  handle.position.z = -0.06;
  group.add(handle);
  const bs = new THREE.Shape();
  bs.moveTo(0, -0.08); bs.lineTo(1.45, -0.12);
  bs.quadraticCurveTo(1.62, 0.05, 1.45, 0.24);
  bs.quadraticCurveTo(0.7, 0.17, 0, 0.1);
  bs.lineTo(0, -0.08);
  const blade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(bs, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 20 }),
    chrome(),
  );
  const bladePivot = new THREE.Group();
  bladePivot.add(blade);
  blade.position.z = -0.015;
  bladePivot.rotation.z = Math.PI - 0.5;
  group.add(bladePivot);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 20), chrome());
  pin.rotation.x = Math.PI / 2;
  group.add(pin);
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return { group, bladePivot };
}

/** Peine de púas finas. */
export function makeComb(color: string) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.1, roughness: 0.3 });
  const spine = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.24, 0.07, 3, 0.03), mat);
  group.add(spine);
  const teeth = 30;
  const tooth = new THREE.BoxGeometry(0.035, 0.5, 0.05);
  const inst = new THREE.InstancedMesh(tooth, mat, teeth);
  const d = new THREE.Object3D();
  for (let i = 0; i < teeth; i++) {
    d.position.set(-1.08 + i * (2.16 / (teeth - 1)), -0.34, 0);
    d.scale.set(1, i < teeth / 2 ? 1 : 0.78, 1);
    d.position.y = -0.12 - 0.25 * d.scale.y;
    d.updateMatrix();
    inst.setMatrixAt(i, d.matrix);
  }
  group.add(inst);
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return group;
}

/** Tarjeta flotante de cita con hora y servicio dibujados en canvas. */
export function makeTicket(o: { time: string; label: string; accent: string; bg: string; fg: string; muted: string; badge?: string }) {
  const group = new THREE.Group();
  const W = 1.7, H = 0.66;
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(W, H, 0.06, 4, 0.1),
    new THREE.MeshStandardMaterial({ color: o.bg, roughness: 0.45, metalness: 0.05 }),
  );
  group.add(body);
  const c = document.createElement('canvas');
  c.width = 680; c.height = 264;
  const g = c.getContext('2d')!;
  g.fillStyle = o.accent;
  g.beginPath(); g.roundRect(30, 46, 12, 172, 6); g.fill();
  g.fillStyle = o.fg;
  g.font = '700 92px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
  g.fillText(o.time, 70, 128);
  g.fillStyle = o.muted;
  g.font = '500 46px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
  g.fillText(o.label, 72, 196);
  // check
  g.fillStyle = o.accent;
  g.beginPath(); g.arc(590, 132, 50, 0, Math.PI * 2); g.fill();
  g.strokeStyle = o.badge ?? '#ffffff'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(566, 134); g.lineTo(584, 152); g.lineTo(616, 116); g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.04, H - 0.04), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  face.position.z = 0.032;
  group.add(face);
  group.traverse((x) => { if ((x as THREE.Mesh).isMesh) x.castShadow = true; });
  return group;
}

export function disposeScene(scene: THREE.Scene) {
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    mats.forEach((mat: any) => { if (mat.map) mat.map.dispose(); mat.dispose(); });
  });
}

/** Bucle de render que se pausa fuera de pantalla o con la pestaña oculta. */
export function runLoop(el: HTMLElement, frame: (dt: number, t: number) => void, reduced: boolean) {
  let raf = 0, visible = true, last = performance.now(), t = 0;
  const step = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now; t += dt;
    frame(dt, t);
    if (visible && !document.hidden && !reduced) raf = requestAnimationFrame(step);
    else raf = 0;
  };
  const kick = () => { if (!raf && visible && !document.hidden && !reduced) { last = performance.now(); raf = requestAnimationFrame(step); } };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { threshold: 0.01 });
  io.observe(el);
  const onVis = () => kick();
  document.addEventListener('visibilitychange', onVis);
  // primer fotograma siempre (también con movimiento reducido)
  frame(0.016, reduced ? 2.2 : 0);
  kick();
  return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener('visibilitychange', onVis); };
}
