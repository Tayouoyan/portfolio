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

const accentMats = [];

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


/* état */
let open = 0, openTarget = 0, tiltX = 0, tiltY = 0, mx = 0, my = 0, touched = false, flash = 0, hover = false, W = 0, H = 0;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();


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
});
box.addEventListener('pointerleave', () => { mx = my = 0; });

const ease = t => t * t * (3 - 2 * t);
let last = performance.now(), visible = true;
function render(t) {
  const dt = Math.min(0.05, (t - last) / 1000); last = t;
  accent.copy(ORANGE);
  /* inclinaison selon la souris */
  tiltY += ((mx * 0.55) - tiltY) * Math.min(1, dt * 3); tiltX += ((-my * 0.32) - tiltX) * Math.min(1, dt * 3);
  const tt = reduce ? 0 : t / 1000;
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
requestAnimationFrame(loop);
