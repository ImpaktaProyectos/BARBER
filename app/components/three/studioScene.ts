// Propuesta B: escena clara estilo producto. Una semana de agenda en 3D:
// las tijeras vuelan a cada hueco, cortan, y la cita queda reservada.
import { THREE, RoundedBoxGeometry, makeRenderer, studioEnvironment, makePole, makeScissors, disposeScene, runLoop } from './kit';

const DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'];
const TIMES = ['10:00', '11:00', '12:00', '16:00', '17:00', '18:00'];

function label(text: string, color: string, w = 256, h = 96, size = 54, weight = 600) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  g.font = `${weight} ${size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function mountStudio(canvas: HTMLCanvasElement, host: HTMLElement, reduced: boolean, onBook?: (d: { day: string; time: string; count: number }) => void) {
  const renderer = makeRenderer(canvas, { shadows: true });
  const scene = new THREE.Scene();
  const env = studioEnvironment(renderer, scene);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight('#ffffff', '#c9d3ea', 0.9));
  const sun = new THREE.DirectionalLight('#ffffff', 2.1);
  sun.position.set(-4, 9, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -6; sun.shadow.camera.right = 6; sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6;
  sun.shadow.radius = 6; sun.shadow.bias = -0.0005;
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.1, color: '#1a2a5a' }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.09; ground.receiveShadow = true;
  scene.add(ground);

  const board = new THREE.Group();
  scene.add(board);

  const base = new THREE.Mesh(new RoundedBoxGeometry(6.1, 0.12, 5.3, 4, 0.06), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 }));
  base.position.y = -0.03; base.receiveShadow = true; base.castShadow = true;
  board.add(base);

  const cobalt = new THREE.Color('#2451DC');
  const idle = new THREE.Color('#e3e8f2');
  const cols = DAYS.length, rows = TIMES.length;
  const tw = 0.92, td = 0.6, gx = 1.06, gz = 0.72;
  const x0 = -((cols - 1) * gx) / 2 + 0.25, z0 = -((rows - 1) * gz) / 2 + 0.3;
  const tileGeo = new RoundedBoxGeometry(tw, 0.12, td, 3, 0.05);
  const checkTex = label('✓', '#ffffff', 128, 128, 84, 700);
  type Tile = { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; check: THREE.Mesh; p: number; booked: boolean; day: string; time: string };
  const tiles: Tile[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const mat = new THREE.MeshStandardMaterial({ color: idle.clone(), roughness: 0.5, metalness: 0.02 });
    const mesh = new THREE.Mesh(tileGeo, mat);
    mesh.position.set(x0 + c * gx, 0.09, z0 + r * gz);
    mesh.castShadow = true; mesh.receiveShadow = true;
    const check = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), new THREE.MeshBasicMaterial({ map: checkTex, transparent: true, opacity: 0, toneMapped: false }));
    check.rotation.x = -Math.PI / 2; check.position.y = 0.065;
    mesh.add(check);
    board.add(mesh);
    tiles.push({ mesh, mat, check, p: 0, booked: false, day: DAYS[c], time: TIMES[r] });
  }
  // cabeceras de días y horas
  DAYS.forEach((d, c) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), new THREE.MeshBasicMaterial({ map: label(d, '#5b6578'), transparent: true, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x0 + c * gx, 0.035, z0 - 0.62);
    board.add(m);
  });
  TIMES.forEach((t, r) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.23), new THREE.MeshBasicMaterial({ map: label(t, '#8a93a6', 256, 96, 50, 500), transparent: true, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x0 - 0.86, 0.035, z0 + r * gz);
    board.add(m);
  });

  const pole = makePole(['#2451DC', '#ffffff', '#0f1a3d', '#ffffff'], { height: 1.9 });
  pole.group.scale.setScalar(0.62);
  pole.group.position.set(-3.55, 0.95, -2.2);
  board.add(pole.group);

  const sc = makeScissors('#2451DC');
  sc.group.scale.setScalar(0.62);
  board.add(sc.group);
  const scPos = new THREE.Vector3(1.5, 1.6, 1.5);
  sc.group.position.copy(scPos);

  // orden de reservas: mezcla fija para que parezca una semana real
  const order = [7, 2, 13, 21, 0, 16, 9, 26, 4, 18, 11, 23, 28, 6, 14, 19, 1, 25];
  let idx = 0, phase: 'fly' | 'cut' | 'rest' | 'reset' = 'fly', ph = 0, count = 0;
  const targetPos = new THREE.Vector3();

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const far = w / h < 0.9 ? 1.5 : 1.18;
    camera.position.set(6.2 * far, 7.4 * far, 8.4 * far);
    camera.lookAt(-0.15, -0.35, 0.15);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const target = { x: 0 }, cur = { x: 0 };
  const onMove = (e: PointerEvent) => { const r = host.getBoundingClientRect(); target.x = ((e.clientX - r.left) / r.width - 0.5) * 2; };
  if (!reduced) window.addEventListener('pointermove', onMove, { passive: true });

  if (reduced) {
    order.slice(0, 11).forEach((i) => { tiles[i].booked = true; tiles[i].p = 1; });
    sc.group.position.set(x0 + 2 * gx, 1.1, z0 + 2 * gz);
    sc.snip(0.6);
  }

  const stop = runLoop(host, (dt, t) => {
    pole.tick(dt);
    if (!reduced) {
      const tile = tiles[order[idx % order.length]];
      targetPos.copy(tile.mesh.position).add(new THREE.Vector3(0.2, 0.95, 0.05));
      ph += dt;
      if (phase === 'fly') {
        sc.group.position.lerp(targetPos, 1 - Math.pow(0.0008, dt));
        sc.snip(0.55 + 0.1 * Math.sin(t * 6));
        if (sc.group.position.distanceTo(targetPos) < 0.06 || ph > 1.1) { phase = 'cut'; ph = 0; }
      } else if (phase === 'cut') {
        sc.snip(Math.abs(Math.cos(ph * Math.PI * 3.2)) * 0.75);
        sc.group.position.y = targetPos.y - Math.sin(Math.min(ph / 0.32, 1) * Math.PI) * 0.22;
        if (ph > 0.32 && !tile.booked) {
          tile.booked = true; count++;
          onBook?.({ day: tile.day, time: tile.time, count });
        }
        if (ph > 0.55) { phase = 'rest'; ph = 0; }
      } else if (phase === 'rest') {
        sc.snip(0.2);
        if (ph > 0.25) {
          idx++; ph = 0;
          phase = idx % order.length === 0 ? 'reset' : 'fly';
        }
      } else if (phase === 'reset') {
        sc.group.position.lerp(scPos, 1 - Math.pow(0.01, dt));
        if (ph > 0.4) tiles.forEach((tl) => (tl.booked = false));
        if (ph > 1.8) { phase = 'fly'; ph = 0; count = 0; onBook?.({ day: '', time: '', count: 0 }); }
      }
      sc.group.rotation.set(-0.85, 0.3 + Math.sin(t * 1.3) * 0.12, 0.75);
    } else {
      sc.group.rotation.set(-0.85, 0.3, 0.75);
    }
    for (const tl of tiles) {
      const goal = tl.booked ? 1 : 0;
      tl.p += (goal - tl.p) * (1 - Math.pow(0.002, dt));
      tl.mat.color.copy(idle).lerp(cobalt, tl.p);
      const pop = tl.booked ? Math.sin(Math.min(tl.p, 1) * Math.PI) * 0.35 : 0;
      tl.mesh.scale.set(1 + pop * 0.08, 1 + pop * 2.2, 1 + pop * 0.08);
      tl.mesh.position.y = 0.09 + tl.p * 0.05;
      (tl.check.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (tl.p - 0.5) * 2);
    }
    cur.x += (target.x - cur.x) * (1 - Math.exp(-dt * 2.6));
    board.rotation.y = cur.x * 0.1 + Math.sin(t * 0.25) * 0.03;
    renderer.render(scene, camera);
  }, reduced);

  return () => {
    stop(); ro.disconnect();
    window.removeEventListener('pointermove', onMove);
    disposeScene(scene); env.dispose(); renderer.dispose();
  };
}
