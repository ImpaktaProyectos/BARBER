// Propuesta A: escena oscura y cinematográfica. Poste de barbero clásico,
// tijeras que cortan, navaja y peine flotando, y citas confirmadas orbitando.
import { THREE, makeRenderer, studioEnvironment, makePole, makeScissors, makeRazor, makeComb, makeTicket, disposeScene, runLoop } from './kit';

export function mountNoir(canvas: HTMLCanvasElement, host: HTMLElement, reduced: boolean) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const env = studioEnvironment(renderer, scene);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.2, 10);

  scene.add(new THREE.AmbientLight('#ffffff', 0.25));
  const key = new THREE.DirectionalLight('#fff4ea', 2.2); key.position.set(3, 5, 6); scene.add(key);
  const rimRed = new THREE.PointLight('#ff4a3d', 26, 12); rimRed.position.set(-3.2, 1.5, -1.5); scene.add(rimRed);
  const rimCool = new THREE.PointLight('#7fa2ff', 14, 12); rimCool.position.set(3.4, -1.8, 0.5); scene.add(rimCool);

  const rig = new THREE.Group();
  scene.add(rig);

  const pole = makePole(['#d8382f', '#f4f4f2', '#1f3f9a', '#f4f4f2'], { height: 2.9 });
  pole.group.position.set(0.35, 0.05, 0);
  pole.group.rotation.z = -0.16;
  pole.group.rotation.x = 0.08;
  rig.add(pole.group);

  const sc = makeScissors('#16171b');
  sc.group.scale.setScalar(0.78);
  sc.group.position.set(-0.75, 1.3, 1.1);
  rig.add(sc.group);

  const razor = makeRazor('#1b1c21');
  razor.group.scale.setScalar(0.72);
  razor.group.position.set(1.45, -1.2, 1.1);
  rig.add(razor.group);

  const comb = makeComb('#e2483d');
  comb.scale.setScalar(0.62);
  comb.position.set(-1.3, -1.5, 0.3);
  comb.rotation.set(0.3, 0.5, 0.35);
  rig.add(comb);

  const ticketStyle = { accent: '#e2483d', bg: '#1b1c21', fg: '#f3f3f1', muted: '#a4a8b1' };
  const tickets = [
    { g: makeTicket({ ...ticketStyle, time: '10:30', label: 'Corte + barba' }), r: 2.0, y: 0.95, sp: 0.32, ph: 0.2 },
    { g: makeTicket({ ...ticketStyle, time: '12:00', label: 'Degradado' }), r: 2.15, y: -0.45, sp: 0.32, ph: 2.3 },
    { g: makeTicket({ ...ticketStyle, time: '17:15', label: 'Hueco cubierto' }), r: 1.95, y: 0.2, sp: 0.32, ph: 4.3 },
  ];
  tickets.forEach((tk) => { tk.g.scale.setScalar(0.78); rig.add(tk.g); });

  // parallax con el puntero (suavizado, fuera del ciclo de React)
  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
  };
  if (!reduced) window.addEventListener('pointermove', onMove, { passive: true });

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w / h < 1.2 ? 12.8 : 10;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const stop = runLoop(host, (dt, t) => {
    pole.tick(dt);
    pole.group.rotation.y += dt * 0.25;
    // tijeras: dos cortes rápidos y pausa
    const cyc = t % 2.4;
    const open = cyc < 0.9 ? Math.abs(Math.sin(cyc * Math.PI * 2.2)) : 0.15 + 0.1 * Math.sin(t * 2);
    sc.snip(open);
    sc.group.rotation.set(0.12 + Math.sin(t * 0.6) * 0.1, -0.15 + Math.sin(t * 0.4) * 0.18, -0.42 + Math.sin(t * 0.5) * 0.08);
    sc.group.position.y = 1.3 + Math.sin(t * 1.1) * 0.12;
    razor.group.rotation.set(0.35 + Math.sin(t * 0.5) * 0.1, 0.4 + Math.sin(t * 0.3) * 0.5, 0.35);
    razor.bladePivot.rotation.z = Math.PI - 0.55 + Math.sin(t * 0.9) * 0.12;
    razor.group.position.y = -1.15 + Math.sin(t * 0.9 + 1) * 0.1;
    comb.rotation.y = 0.5 + Math.sin(t * 0.35) * 0.4;
    comb.position.y = -1.55 + Math.sin(t * 0.8 + 2) * 0.08;
    tickets.forEach((tk) => {
      const a = t * tk.sp + tk.ph;
      tk.g.position.set(Math.cos(a) * tk.r + 0.35, tk.y + Math.sin(t * 0.9 + tk.ph) * 0.1, Math.sin(a) * tk.r * 0.75);
      tk.g.lookAt(camera.position.x, tk.g.position.y, camera.position.z);
      const front = Math.sin(a) > -0.2 ? 1 : 0.35;
      tk.g.scale.setScalar(0.78 * (0.85 + 0.15 * front));
    });
    const damp = 1 - Math.exp(-dt * 3.2);
    cur.x += (target.x - cur.x) * damp;
    cur.y += (target.y - cur.y) * damp;
    rig.rotation.y = cur.x * 0.18;
    rig.rotation.x = cur.y * 0.08;
    renderer.render(scene, camera);
  }, reduced);

  return () => {
    stop(); ro.disconnect();
    window.removeEventListener('pointermove', onMove);
    disposeScene(scene); env.dispose(); renderer.dispose();
  };
}
