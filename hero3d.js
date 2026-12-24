/* Hero 3D : un cadenas que l'on peut ouvrir, entouré d'un réseau.
   Si WebGL ou ce module échoue, l'illustration 2D de la page reste en place. */
import * as THREE from './three.module.min.js';

const box = document.getElementById('banner');
const cv = document.getElementById('art3d');
const hint = document.getElementById('lockhint');
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) { throw e; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x070605, 0.055);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(0, 0, 9);

const ORANGE = new THREE.Color(0xff7a1a);
const GREEN = new THREE.Color(0x3ddc84);
const accent = ORANGE.clone();

/* lumières */
scene.add(new THREE.AmbientLight(0xffffff, 0.45));
const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-3, 4, 5); scene.add(key);
const rim = new THREE.PointLight(0xff7a1a, 40, 14); rim.position.set(3.5, 1.5, 3); scene.add(rim);
const back = new THREE.PointLight(0xff4d00, 30, 14); back.position.set(-3, -2, -3); scene.add(back);

/* groupe principal */
const world = new THREE.Group(); scene.add(world);
const lock = new THREE.Group(); world.add(lock);

/* corps du cadenas : rectangle arrondi extrudé */
function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
const bodyGeo = new THREE.ExtrudeGeometry(roundedRect(2.0, 1.6, 0.22), { depth: 0.7, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 4, curveSegments: 16 });
bodyGeo.center();
const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2e251f, metalness: 0.55, roughness: 0.32 });
const body = new THREE.Mesh(bodyGeo, bodyMat); lock.add(body);
const edgeMat = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.9 });
const edges = new THREE.LineSegments(new THREE.EdgesGeometry(bodyGeo, 35), edgeMat); lock.add(edges);

/* face avant : plaque + trou de serrure */
const front = bodyGeo.boundingBox ? bodyGeo.boundingBox.max.z : 0.42;
bodyGeo.computeBoundingBox();
const zf = bodyGeo.boundingBox.max.z + 0.004;
const plateMat = new THREE.MeshBasicMaterial({ color: accent });
const hole = new THREE.Group(); hole.position.set(0, -0.02, zf); lock.add(hole);
const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.26, 40), plateMat); hole.add(ring);
const dark = new THREE.MeshBasicMaterial({ color: 0x0a0807 });
const dot = new THREE.Mesh(new THREE.CircleGeometry(0.17, 40), dark); dot.position.z = 0.001; hole.add(dot);
const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.4), dark); slot.position.set(0, -0.3, 0.001); hole.add(slot);
const slotEdge = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.46), plateMat); slotEdge.position.set(0, -0.3, 0); hole.add(slotEdge);

/* anse : pivot sur la jambe droite */
const shackle = new THREE.Group(); shackle.position.set(0.62, 0.8 - 0.02, 0); lock.add(shackle);
const shMat = new THREE.MeshStandardMaterial({ color: 0xd9dadc, metalness: 1, roughness: 0.28 });
const arc = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.11, 24, 64, Math.PI), shMat); arc.position.set(-0.62, 0.45, 0); shackle.add(arc);
const legGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.45, 24);
const legL = new THREE.Mesh(legGeo, shMat); legL.position.set(-1.24, 0.225, 0); shackle.add(legL);
const legR = new THREE.Mesh(legGeo, shMat); legR.position.set(0, 0.225, 0); shackle.add(legR);

/* réseau autour : icosaèdre de nœuds */
const net = new THREE.Group(); world.add(net);
const ico = new THREE.IcosahedronGeometry(3.1, 1);
const pos = ico.attributes.position, seen = new Map(), pts = [];
for (let i = 0; i < pos.count; i++) {
  const k = [pos.getX(i), pos.getY(i), pos.getZ(i)].map(v => v.toFixed(3)).join();
  if (!seen.has(k)) { seen.set(k, pts.length); pts.push(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i))); }
}
const pairs = [];
for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[i].distanceTo(pts[j]) < 1.95) pairs.push([i, j]);
const lineArr = new Float32Array(pairs.length * 6);
pairs.forEach((p, n) => { pts[p[0]].toArray(lineArr, n * 6); pts[p[1]].toArray(lineArr, n * 6 + 3); });
const netGeo = new THREE.BufferGeometry(); netGeo.setAttribute('position', new THREE.BufferAttribute(lineArr, 3));
const netMat = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.22 });
net.add(new THREE.LineSegments(netGeo, netMat));
const nodeGeo = new THREE.BufferGeometry().setFromPoints(pts);
const nodeMat = new THREE.PointsMaterial({ color: 0xffe3cc, size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.95 });
net.add(new THREE.Points(nodeGeo, nodeMat));

/* paquets de données qui circulent sur le réseau */
const packets = [];
const pkGeo = new THREE.SphereGeometry(0.055, 12, 12);
const pkMat = new THREE.MeshBasicMaterial({ color: accent });
for (let i = 0; i < 16; i++) {
  const m = new THREE.Mesh(pkGeo, pkMat); net.add(m);
  packets.push({ m, a: pts[0], b: pts[1], t: Math.random(), v: 0.25 + Math.random() * 0.45, cur: 0 });
}
function nextEdge(p) {
  const from = p.curTo != null ? p.curTo : (Math.random() * pts.length) | 0;
  const opts = pairs.filter(e => e[0] === from || e[1] === from);
  const e = opts[(Math.random() * opts.length) | 0];
  p.curFrom = from; p.curTo = e[0] === from ? e[1] : e[0];
  p.a = pts[p.curFrom]; p.b = pts[p.curTo]; p.t = 0;
}
packets.forEach(nextEdge);

/* poussière lointaine */
const N = 650, dust = new Float32Array(N * 3);
for (let i = 0; i < N; i++) {
  const r = 5 + Math.random() * 11, th = Math.random() * 6.2832, ph = Math.acos(2 * Math.random() - 1);
  dust[i * 3] = r * Math.sin(ph) * Math.cos(th); dust[i * 3 + 1] = r * Math.cos(ph) * 0.7; dust[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th) - 2;
}
const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
const dMat = new THREE.PointsMaterial({ color: 0xffb27a, size: 0.035, transparent: true, opacity: 0.6, sizeAttenuation: true });
const dustPts = new THREE.Points(dGeo, dMat); scene.add(dustPts);


/* photo en relief : hero.jpg devient une surface 3D (la luminosité sert de hauteur) */
const photoMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { map: { value: null }, amt: { value: 0 }, bend: { value: 0.012 }, relief: { value: 1.1 }, accent: { value: accent } },
  vertexShader: `
    uniform sampler2D map; uniform float bend, relief; varying vec2 vUv; varying float vL;
    void main(){ vUv = uv; vec3 c = texture2D(map, uv).rgb; vL = dot(c, vec3(.299,.587,.114));
      vec3 p = position; p.z += vL * relief - bend * p.x * p.x;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
  fragmentShader: `
    uniform sampler2D map; uniform float amt; uniform vec3 accent; varying vec2 vUv; varying float vL;
    void main(){ vec3 c = texture2D(map, vUv).rgb; float l = dot(c, vec3(.299,.587,.114));
      vec3 col = mix(vec3(.02,.015,.012), accent * 1.25, pow(l, 1.15)) * (.55 + .35 * l);
      float edge = smoothstep(0., .14, vUv.x) * smoothstep(1., .86, vUv.x) * smoothstep(0., .18, vUv.y) * smoothstep(1., .82, vUv.y);
      float left = smoothstep(.0, .6, vUv.x);
      gl_FragColor = vec4(col, amt * edge * (.25 + .75 * left)); }`
});
const photo = new THREE.Mesh(new THREE.PlaneGeometry(22, 12.4, 220, 124), photoMat);
photo.position.set(0, 0, -5.5); photo.renderOrder = -1; scene.add(photo);
new THREE.TextureLoader().load('hero.jpg', t => { t.colorSpace = THREE.NoColorSpace; photoMat.uniforms.map.value = t; photoLoaded = true; });
let photoLoaded = false;

/* onde de choc au clic */
const wave = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 96), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
world.add(wave);
let waveT = 1;

/* état */
let open = 0, openTarget = 0, tiltX = 0, tiltY = 0, mx = 0, my = 0, touched = false, flash = 0, hover = false, W = 0, H = 0;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();

function setOpen(v, byUser) {
  openTarget = v ? 1 : 0; waveT = 0; flash = 1;
  if (byUser) touched = true;
  if (hint) hint.textContent = v ? 'Accès accordé. Cliquez pour refermer' : 'Verrouillé. Cliquez pour ouvrir';
}

function layout() {
  const r = box.getBoundingClientRect();
  if (!r.width) return;
  W = r.width; H = r.height;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  const narrow = W < 760;
  camera.fov = narrow ? 46 : 38;
  camera.updateProjectionMatrix();
  const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z, visW = visH * camera.aspect;
  if (narrow) { world.position.set(0, visH * 0.27, 0); world.scale.setScalar(Math.min(0.62, visW / 8.6)); }
  else { world.position.set(visW * 0.2, visH * 0.02, 0); world.scale.setScalar(Math.min(1.0, visH / 7.8)); }
  if (hint) { hint.style.left = narrow ? '50%' : (50 + 20) + '%'; }
  render(performance.now());
}

box.addEventListener('pointermove', e => {
  const r = box.getBoundingClientRect();
  mx = ((e.clientX - r.left) / r.width) * 2 - 1; my = -(((e.clientY - r.top) / r.height) * 2 - 1);
  ndc.set(mx, my); ray.setFromCamera(ndc, camera);
  const h = ray.intersectObject(lock, true).length > 0;
  if (h !== hover) { hover = h; box.style.cursor = h ? 'pointer' : ''; }
});
box.addEventListener('pointerleave', () => { mx = my = 0; hover = false; box.style.cursor = ''; });
box.addEventListener('click', e => {
  const r = box.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
  ray.setFromCamera(ndc, camera);
  if (ray.intersectObject(lock, true).length) setOpen(!openTarget, true);
});

const ease = t => t * t * (3 - 2 * t);
let last = performance.now(), visible = true;
function render(t) {
  const dt = Math.min(0.05, (t - last) / 1000); last = t;
  /* ouverture */
  open += (openTarget - open) * Math.min(1, dt * 4.2);
  const o = ease(Math.min(1, Math.max(0, open)));
  shackle.position.y = 0.78 + o * 0.3;
  shackle.rotation.y = o * Math.PI * 0.62;
  /* couleur : orange (fermé) -> vert (ouvert) */
  accent.copy(ORANGE).lerp(GREEN, o);
  edgeMat.color.copy(accent); netMat.color.copy(accent); plateMat.color.copy(accent); pkMat.color.copy(accent); wave.material.color.copy(accent);
  rim.color.copy(accent);
  /* inclinaison selon la souris */
  tiltY += ((mx * 0.55) - tiltY) * Math.min(1, dt * 3); tiltX += ((-my * 0.32) - tiltX) * Math.min(1, dt * 3);
  const tt = reduce ? 0 : t / 1000;
  lock.rotation.y = tiltY + Math.sin(tt * 0.5) * 0.18 + (hover ? 0.1 : 0);
  lock.rotation.x = tiltX + Math.sin(tt * 0.37) * 0.05;
  lock.position.y = Math.sin(tt * 0.9) * 0.06;
  lock.scale.setScalar(1 + flash * 0.06 + (hover ? 0.03 : 0));
  net.rotation.y = tt * 0.12 + tiltY * 0.4; net.rotation.x = tt * 0.05 + tiltX * 0.4;
  dustPts.rotation.y = tt * 0.015 - mx * 0.04; dustPts.rotation.x = my * 0.02;
  netMat.opacity = 0.2 + flash * 0.5; nodeMat.size = 0.09 + flash * 0.05;
  flash *= 0.93;
  /* photo : apparition + parallaxe */
  if (photoLoaded) photoMat.uniforms.amt.value = Math.min(1, photoMat.uniforms.amt.value + dt * 0.8);
  photo.rotation.y = -tiltY * 0.22 + Math.sin(tt * 0.2) * 0.05; photo.rotation.x = tiltX * 0.18;
  photo.position.x = -mx * 0.5; photo.position.y = -my * 0.25;
  /* paquets */
  packets.forEach(p => { p.t += dt * p.v; if (p.t >= 1) nextEdge(p); p.m.position.lerpVectors(p.a, p.b, p.t); });
  /* onde */
  if (waveT < 1) { waveT += dt * 0.9; const s = 0.6 + waveT * 5.4; wave.scale.set(s, s, s); wave.material.opacity = 0.55 * (1 - waveT); wave.lookAt(camera.position); }
  else wave.material.opacity = 0;
  renderer.render(scene, camera);
}

function loop(t) {
  if (!reduce && visible && !document.hidden) render(t);
  requestAnimationFrame(loop);
}
new ResizeObserver(layout).observe(box);
new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(box);

layout();
/* prêt : on masque l'ancienne illustration 2D */
window.__hero3d = true;
cv.classList.add('on');
const old = document.getElementById('art'); if (old) old.style.display = 'none';
const bg = document.getElementById('bgimg'); if (bg) bg.remove();
box.classList.add('has3d');
if (hint) { hint.style.opacity = '1'; hint.textContent = 'Verrouillé. Cliquez pour ouvrir'; }
requestAnimationFrame(loop);
/* petite démonstration, une seule fois, pour montrer que ça se manipule */
if (!reduce) {
  setTimeout(() => { if (!touched) setOpen(true, false); }, 2200);
  setTimeout(() => { if (!touched) setOpen(false, false); }, 4800);
}
