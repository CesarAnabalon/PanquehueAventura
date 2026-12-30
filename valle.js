// Panquehue Aventura: valle 3D recorrido con el scroll.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
let canvas = $('#valle');
const estado = $('#estado');
const paradas = $$('.parada'), enlaces = $$('#ruta a');
const quieto = matchMedia('(prefers-reduced-motion:reduce)');
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const paso = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- Avance: 0 = inicio, 1 = quiénes somos, 2..7 = paseos, 8 = noche ----------
let centros = [];
function medir() {
  const c = e => { const r = e.getBoundingClientRect(); return r.top + scrollY + r.height / 2 - innerHeight / 2; };
  centros = [...paradas.map(c), c($('.noche')) + innerHeight * .1];
  centros[0] = 0;
}
function avance() {
  const y = scrollY;
  for (let i = 0; i < centros.length - 1; i++) if (y < centros[i + 1])
    return i + paso(.08, .92, (y - centros[i]) / (centros[i + 1] - centros[i]));
  return centros.length - 1;
}
function marcar() {
  const p = avance(), n = Math.min(Math.round(p), 7);
  enlaces.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'));
  if (vistas) mostrarVista(p);
  $('#ruta').classList.toggle('fuera', (innerWidth <= 820 && n === 0) || $('#que-hacemos').getBoundingClientRect().top < innerHeight * .75);
}
// ---------- Respaldo: si no hay 3D, el mismo recorrido en imágenes ----------
let vistas = null;
function usarVistas() {
  if (vistas) return;
  const caja = document.createElement('div'); caja.id = 'vistas'; caja.setAttribute('aria-hidden', 'true');
  vistas = Array.from({ length: 9 }, () => caja.appendChild(new Image()));
  canvas.after(caja); mostrarVista(avance());
}
function quitarVistas() { if (vistas) { vistas = null; $('#vistas').remove(); } }
function mostrarVista(p) {
  const n = Math.round(p);
  vistas.forEach((v, i) => { if (Math.abs(i - n) < 2 && !v.src) v.src = `vistas/${i}.jpg`; v.classList.toggle('activa', i === n); });
}

medir(); marcar();
addEventListener('scroll', marcar, { passive: true });
new ResizeObserver(() => { medir(); marcar(); }).observe(document.body);

const ESPERAS = [800, 2500, 6000]; // la tarjeta gráfica puede tardar en volver a responder
function arrancar(intento) {
  try { iniciar(); quitarVistas(); estado.textContent = ''; }
  catch (e) {
    console.error(e); usarVistas();
    const nuevo = canvas.cloneNode(); nuevo.className = ''; canvas.replaceWith(nuevo); canvas = nuevo;
    if (e.sinWebGL && intento < ESPERAS.length) { estado.textContent = 'Cargando el paisaje 3D…'; setTimeout(arrancar, ESPERAS[intento], intento + 1); }
    else estado.textContent = 'Este navegador no pudo partir el 3D, así que verás el recorrido en imágenes. Para verlo en 3D, activa la aceleración por hardware en la configuración del navegador.';
  }
}
function crearRenderer() { // de mejor a más liviano
  let error;
  for (const o of [{ antialias: true, powerPreference: 'high-performance' }, { antialias: true }, { antialias: false, powerPreference: 'low-power', precision: 'mediump' }]) {
    try { return new THREE.WebGLRenderer({ canvas, ...o }); } catch (e) { error = e; }
  }
  error.sinWebGL = true; throw error;
}
arrancar(0);

function iniciar() {
THREE.ColorManagement.enabled = true; THREE.ColorManagement.legacyMode = false;
let perdido = false;
const T = THREE, chico = Math.min(innerWidth, innerHeight) < 600;
const R = crearRenderer();
canvas.addEventListener('webglcontextlost', () => { perdido = true; usarVistas(); });
canvas.addEventListener('webglcontextrestored', () => { perdido = false; quitarVistas(); });
let dpr = Math.min(devicePixelRatio || 1, chico ? 1.6 : 1.75);
R.outputEncoding = T.sRGBEncoding;
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const esc = new T.Scene(), cam = new T.PerspectiveCamera(48, 1, .5, 1400);
esc.fog = new T.Fog(0xffffff, 60, 420);

// ---------- Azar y ruido ----------
let sem = 7; const az = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + (b - a) * sem / 2147483647; };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function ruido(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
const cresta = (x, y) => { let s = 0, a = .55; for (let k = 0; k < 4; k++) { s += a * (1 - Math.abs(2 * ruido(x, y) - 1)); x = x * 2.1 + 5; y = y * 2.1 + 9; a *= .48; } return s; };

// ---------- Terreno ----------
const rioZ = x => 26 + 7 * Math.sin(x * .025) + 3 * Math.sin(x * .06);
const caminoZ = x => -6 + 3 * Math.sin(x * .05) - 7 * paso(120, 150, x) + 5 * Math.sin(x * .22) * paso(118, 130, x);
const GIG = [30, -78], CHO = [-30, -47], LAG = [[-50, 9, 9], [-36, 14, 6], [-63, 13, 5]];
function altura(x, z) {
  const n = paso(-24, -92, z), s = paso(48, 112, z), c = cresta(x * .017 + 3, z * .017);
  let y = n * (10 + 46 * c * c) + s * (8 + 42 * c * c);
  const dc = Math.abs(z - caminoZ(x));
  y += (ruido(x * .12, z * .12) - .35) * 1.1 * paso(2, 9, dc);
  y += 40 * Math.pow(clamp(1 - Math.hypot(x - GIG[0], z - GIG[1]) / 50), 1.35);
  y += 17 * paso(CHO[1] + 3, CHO[1] - 4, z) * paso(24, 9, Math.abs(x - CHO[0])) * (1 - .22 * Math.exp(-(((x - CHO[0]) / 3.5) ** 2)));
  y += 24 * paso(116, 156, x) * paso(222, 172, x) * paso(14, -12, z);
  y -= 2.6 * Math.exp(-(((z - rioZ(x)) / 5.5) ** 2));
  for (const [a, b, r] of LAG) y -= 2.4 * paso(r * 1.25, r * .5, Math.hypot(x - a, (z - b) * 1.4));
  return y;
}
const X0 = -220, Z0 = -140, NX = chico ? 170 : 210, NZ = chico ? 98 : 122, DX = 500 / NX, DZ = 290 / NZ;
const malla = new Float32Array((NX + 1) * (NZ + 1));
for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) malla[j * (NX + 1) + i] = altura(X0 + i * DX, Z0 + j * DZ);
function suelo(x, z) { // altura exacta sobre los triángulos
  const u = clamp((x - X0) / DX, 0, NX - .001), v = clamp((z - Z0) / DZ, 0, NZ - .001), i = u | 0, j = v | 0, f = u - i, g = v - j, w = NX + 1;
  const a = malla[j * w + i], d = malla[j * w + i + 1], b = malla[(j + 1) * w + i], c = malla[(j + 1) * w + i + 1];
  return f + g <= 1 ? a + f * (d - a) + g * (b - a) : c + (1 - f) * (b - c) + (1 - g) * (d - c);
}
const col = h => new T.Color(h);
{
  const pos = [], cor = [], q = new T.Color(), k = new T.Color();
  const campos = ['#7fa045', '#96ad4c', '#5f8c40', '#c9b058', '#6f9a4a', '#a8b556'].map(col);
  const cerro = ['#a58d55', '#8f8a4b', '#b39a60', '#7d8346'].map(col), roca = ['#8d7763', '#9d8872', '#786657'].map(col), orilla = col('#c8b88d');
  const tri = (p) => {
    const cx = (p[0] + p[3] + p[6]) / 3, cy = (p[1] + p[4] + p[7]) / 3, cz = (p[2] + p[5] + p[8]) / 3;
    const pend = Math.max(p[1], p[4], p[7]) - Math.min(p[1], p[4], p[7]), h = hash(cx, cz);
    if (cy < -.25) q.copy(orilla);
    else {
      q.copy(campos[(hash(Math.floor((cx + cz * .2) / 15), Math.floor(cz / 11)) * 6) | 0]);
      k.copy(cerro[(h * 4) | 0]); q.lerp(k, paso(1.5, 7, cy));
      k.copy(roca[(h * 3) | 0]); q.lerp(k, Math.max(paso(2.2, 4.2, pend), paso(38, 62, cy)));
    }
    q.offsetHSL(0, 0, (h - .5) * .05);
    pos.push(...p); for (let n = 0; n < 3; n++) cor.push(q.r, q.g, q.b);
  };
  const P = (i, j) => [X0 + i * DX, malla[j * (NX + 1) + i], Z0 + j * DZ];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j);
    tri([...a, ...b, ...d]); tri([...b, ...c, ...d]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true })); m.castShadow = m.receiveShadow = true; esc.add(m);
}
{ // Cordillera nevada al fondo
  const pos = [], cor = [], nieve = col('#f4f1ea'), azul = col('#7b8a8f'), N = 150;
  const V = (i, k) => { const a = i % N / N * Math.PI * 2, r = 330 + k * 55, h = 30 + 105 * cresta(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9) ** 1.6; return [Math.cos(a) * r * 1.15 + 20, k ? h * (1 - .62 * paso(.7, .95, Math.cos(a))) : -10, Math.sin(a) * r]; };
  for (let i = 0; i < N; i++) {
    const a = V(i, 0), b = V(i + 1, 0), c = V(i, 1), d = V(i + 1, 1), m = (p, q, t) => p.map((v, n) => lerp(v, q[n], t));
    const c1 = m(a, c, .58 + .2 * hash(i, 1)), d1 = m(b, d, .58 + .2 * hash((i + 1) % N, 1));
    const f = (cc, ...v) => { for (const p of v) { pos.push(...p); cor.push(cc.r, cc.g, cc.b); } };
    f(azul, a, b, d1, a, d1, c1); f(nieve, c1, d1, d, c1, d, c);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.computeVertexNormals();
  esc.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
}

// ---------- Agua ----------
const reloj = { value: 0 };
{
  const g = new T.PlaneGeometry(500, 80, 240, 40); g.rotateX(-Math.PI / 2); g.translate(30, -.8, 28);
  const m = new T.MeshPhongMaterial({ color: '#3f93a0', flatShading: true, shininess: 90, specular: '#ffe2b8' });
  m.onBeforeCompile = s => {
    s.uniforms.t = reloj; s.vertexShader = 'uniform float t;\n' + s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.y += .1*sin(position.x*1.7+t*1.6)+.09*sin(position.z*2.3-t*1.3+position.x);');
  };
  const w = new T.Mesh(g, m); w.receiveShadow = true; esc.add(w);
}
const gotas = []; // El Chorro
const caida = u => { const z = CHO[1] - 5 + u * 13, x = CHO[0] + Math.sin(u * 9) * .4; return [x, suelo(x, z) + .3, z]; };
{
  const pos = [], N = 26;
  for (let i = 0; i < N; i++) { const a = caida(i / N), b = caida((i + 1) / N), w = 1 + i / N; pos.push(a[0] - w, a[1], a[2], b[0] - w, b[1], b[2], a[0] + w, a[1], a[2], a[0] + w, a[1], a[2], b[0] - w, b[1], b[2], b[0] + w, b[1], b[2]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  esc.add(new T.Mesh(g, new T.MeshLambertMaterial({ color: '#a9dbe2', emissive: '#2c5c66', side: T.DoubleSide })));
  const f = caida(1), poza = new T.Mesh(new T.CircleGeometry(4.2, 9), new T.MeshPhongMaterial({ color: '#4fa3ad', shininess: 80 }));
  poza.rotation.x = -Math.PI / 2; poza.position.set(f[0], f[1] + .35, f[2] + 1.5); esc.add(poza);
}

// ---------- Instancias ----------
const lam = (c, o) => new T.MeshLambertMaterial({ color: c, flatShading: true, ...o });
const O = new T.Object3D();
function sembrar(geo, mat, lista, sombra = true) { // [x,y,z, sx,sy,sz, ry, color]
  const m = new T.InstancedMesh(geo, mat, lista.length);
  lista.forEach((l, i) => { O.position.set(l[0], l[1], l[2]); O.scale.set(l[3], l[4], l[5]); O.rotation.set(0, l[6] || 0, 0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); if (l[7]) m.setColorAt(i, col(l[7])); });
  m.castShadow = sombra; m.receiveShadow = true; m.frustumCulled = false; esc.add(m); return m;
}
const uno = l => l[(az() * l.length) | 0];
{
  // Álamos en hileras
  const cop = [], tro = [];
  const alamo = (x, z, k = 1) => { const y = suelo(x, z), h = az(6.5, 9.5) * k, w = az(1, 1.4) * k; if (y < -.2) return; cop.push([x, y + 1 + h / 2, z, w, h, w, az(0, 6), uno(['#6f9a3a', '#86a83f', '#a9b244', '#5d8a38'])]); tro.push([x, y + .8, z, .22, 1.8, .22]); };
  for (let x = -122; x < -58; x += 2.7) { alamo(x + az(-.3, .3), caminoZ(x) - 6); if (x > -112) alamo(x, caminoZ(x) - 17); }
  for (let z = -22; z < -10; z += 2.4) { alamo(-70, z); alamo(48, z - 2); }
  for (let x = 40; x < 72; x += 2.8) alamo(x, 13.5 + az(-.4, .4), .9);
  for (let x = -205; x < 210; x += 5) if (Math.abs(x + 50) > 34 && Math.abs(x - 104) > 34) alamo(x, rioZ(x) + 12 + az(-2, 2), .85);
  const g = new T.SphereGeometry(1, 6, 5); g.scale(1, .5, 1);
  sembrar(g, lam('#fff'), cop.map(c => { c[4] *= 1.1; return c; })); sembrar(new T.CylinderGeometry(1, 1.2, 1, 5), lam('#7a5c3e'), tro);

  // Espinos, quiscos y rocas en los cerros
  const esp = [], qui = [], roc = [];
  for (let n = 0; n < 5200 && esp.length < 950; n++) {
    const x = az(-200, 230), z = az(-125, 105), y = suelo(x, z); if (y < 1.6 || y > 48 || az() < y / 60 || Math.abs(z - caminoZ(x)) < 4) continue;
    if (Math.hypot(x - CHO[0], z - CHO[1] - 4) < 7) continue;
    const s = az(.7, 1.7); esp.push([x, y + s * .6, z, s * 1.2, s * .9, s * 1.2, az(0, 6), uno(['#5c7038', '#6d7c3c', '#4d6636', '#7d8443'])]);
  }
  const quisco = (x, z) => { const y = suelo(x, z), h = az(1.6, 3.6); qui.push([x, y + h / 2, z, .34, h, .34]); if (az() > .4) qui.push([x + .6, y + h * .55, z + .1, .24, h * .6, .24]); };
  for (let n = 0; n < 150; n++) { const a = az(0, 6.28), r = az(4, 40); quisco(GIG[0] + Math.cos(a) * r, GIG[1] + Math.sin(a) * r); }
  for (let n = 0; n < 34; n++) quisco(CHO[0] + (az() > .5 ? 1 : -1) * az(6, 24), CHO[1] + az(-6, 14));
  for (let n = 0; n < 230; n++) { const x = az(-190, 220), z = az(-120, -34); if (Math.abs(x - CHO[0]) < 7 && z > -60) continue; const s = az(.4, 1.6); roc.push([x, suelo(x, z) + s * .2, z, s, s * .8, s, az(0, 6)]); }
  for (let n = 0; n < 26; n++) { const s = az(.5, 1.5), l = az() > .5 ? 1 : -1; const x = CHO[0] + l * az(2.6, 6), z = CHO[1] + az(4.5, 11); roc.push([x, suelo(x, z) + s * .3, z, s, s, s, az(0, 6)]); }
  sembrar(new T.IcosahedronGeometry(1, 0), lam('#fff'), esp); sembrar(new T.CylinderGeometry(.8, 1, 1, 7), lam('#5f7d46'), qui); sembrar(new T.DodecahedronGeometry(1, 0), lam('#9a8876'), roc);

  // Viñedos
  const par = [];
  for (let z = -24; z < 10; z += 2.1) for (let x = 54; x < 90; x += 2) if (Math.abs(z - caminoZ(x)) > 2.6 && suelo(x, z) < 4) par.push([x, suelo(x, z) + .65, z, 1.8, az(1, 1.3), .7, 0, uno(['#4f7d34', '#5d8a3a', '#6b9440'])]);
  sembrar(new T.BoxGeometry(1, 1, 1), lam('#fff'), par);

  // Totoras en los humedales
  const tot = [];
  for (const [a, b, r] of LAG) for (let n = 0; n < 110; n++) { const t = az(0, 6.28), k = az(.8, 1.2) * r, x = a + Math.cos(t) * k, z = b + Math.sin(t) * k / 1.4, h = az(.9, 2.2), y = suelo(x, z); if (y > -1.4 && Math.abs(z - caminoZ(x)) > 2) tot.push([x, y + h / 2, z, .14, h, .14, 0, uno(['#7d9a3e', '#9aa84a', '#56803a', '#b59b52'])]); }
  sembrar(new T.ConeGeometry(1, 1, 4), lam('#fff'), tot);

  // Casas de adobe
  const mur = [], tec = [];
  for (const [x, z] of [[-112, -16], [-104, -20], [-78, -19], [-84, 3], [-8, -14], [6, 4], [14, -16], [44, 6], [98, -16], [112, 6], [-92, 6], [20, 6]]) { const y = suelo(x, z), r = az(-.3, .3); mur.push([x, y + 1, z, 4.6, 2.4, 3, r, uno(['#efe0c2', '#e3c79d', '#f3ead8'])]); tec.push([x, y + 2.9, z, 3.3, 1.5, 2.3, r + Math.PI / 4]); }
  const t4 = new T.ConeGeometry(1, 1, 4); sembrar(new T.BoxGeometry(1, 1, 1), lam('#fff'), mur); sembrar(t4, lam('#b4552d'), tec);
}

// ---------- Camino, sendero y puente ----------
const via = u => { const x = lerp(-215, 172, u), z = caminoZ(x); return [x, z]; };
{
  const pos = [], N = 520;
  for (let i = 0; i < N; i++) {
    const [x, z] = via(i / N), [x2, z2] = via((i + 1) / N), L = (a, b, s) => [a, Math.max(suelo(a, b - 1), suelo(a, b), suelo(a, b + 1)) + .16, b + s];
    const a = L(x, z, -1.3), b = L(x, z, 1.3), c = L(x2, z2, -1.3), d = L(x2, z2, 1.3); pos.push(...a, ...b, ...c, ...c, ...b, ...d);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = new T.Mesh(g, lam('#dcc193', { side: T.DoubleSide })); m.receiveShadow = true; esc.add(m);
}
const curva = p => new T.CatmullRomCurve3(p.map(([x, z]) => new T.Vector3(x, 0, z)));
const sendaG = curva([[36, -9], [46, -26], [34, -38], [47, -50], [40, -60], [46, -70], [37, -72], GIG]), sendaC = curva([[-14, -8], [-17, -20], [-12, -29], [-20, -36], [-24.5, -39]]);
{
  const m = []; for (const [c, n] of [[sendaG, 70], [sendaC, 26]]) for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); m.push([p.x, suelo(p.x, p.z) + .2, p.z, .3, .2, .3]); }
  sembrar(new T.SphereGeometry(1, 6, 4), lam('#f08a24', { emissive: '#8a4305' }), m, false);
}
const caja = (g, c, x, y, z, a, b, d) => { const m = new T.Mesh(new T.BoxGeometry(a, b, d), lam(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
const barra = (g, mat, a, b, r) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), m = new T.Mesh(new T.CylinderGeometry(r, r, A.distanceTo(B), 5), mat); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); m.castShadow = true; g.add(m); };
const PX = 104, PZ = rioZ(104), tablero = z => 2.5 - .9 * (1 - (z / 13) ** 2);
{
  const g = new T.Group(), hierro = lam('#c4552a'), cable = lam('#4a3a2e'); g.position.set(PX, 0, PZ); esc.add(g);
  for (const s of [-1, 1]) {
    for (const l of [-1.5, 1.5]) { caja(g, '#c4552a', l, 4, s * 13, .55, 9.5, .55); barra(g, cable, [l, 8.5, s * 13], [l, .3, s * 21], .08); }
    caja(g, '#c4552a', 0, 8.4, s * 13, 3.6, .5, .5); caja(g, '#c4552a', 0, 6, s * 13, 3, .3, .3); caja(g, '#a89a86', 0, .8, s * 14.6, 4.2, 3.2, 3.6);
  }
  for (let i = 0; i < 26; i++) {
    const z = -13 + i, z2 = z + 1, y = tablero(z + .5); caja(g, i % 2 ? '#b98a55' : '#a57745', 0, y, z + .5, 2.8, .16, .86);
    for (const l of [-1.5, 1.5]) { const c = q => 3.7 + 4.8 * (q / 13) ** 2; barra(g, cable, [l, c(z), z], [l, c(z2), z2], .09); if (i % 2) barra(g, cable, [l, y, z + .5], [l, c(z + .5), z + .5], .035); }
  }
}
const Y_G = suelo(...GIG);
{ const g = new T.Group(); g.position.set(GIG[0], Y_G, GIG[1]); esc.add(g); caja(g, '#f6ecd6', 0, 2, 0, .3, 4.4, .3); caja(g, '#f6ecd6', 0, 2.9, 0, 2, .3, .3); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, m = new T.Mesh(new T.DodecahedronGeometry(.6, 0), lam('#9a8876')); m.position.set(Math.cos(a) * .9, .1, Math.sin(a) * .9); g.add(m); } }

// ---------- Personas ----------
const piel = lam('#c98f66'), oscuro = lam('#26302b');
const esfera = (g, m, x, y, z, r, sy = 1) => { const s = new T.Mesh(new T.SphereGeometry(r, 10, 7), m); s.position.set(x, y, z); s.scale.y = sy; s.castShadow = true; g.add(s); return s; };
function ciclista(color, casco) { // mira hacia +x
  const g = new T.Group(), polera = lam(color), marco = lam('#f08a24'), ruedas = [], piernas = [];
  for (const x of [-.78, .78]) {
    const r = new T.Group(); r.position.set(x, .55, 0); g.add(r); ruedas.push(r);
    const t = new T.Mesh(new T.TorusGeometry(.5, .06, 6, 18), oscuro); t.castShadow = true; r.add(t);
    for (let k = 0; k < 3; k++) barra(r, lam('#c9c9c0'), [Math.cos(k * 1.05) * .48, Math.sin(k * 1.05) * .48, 0], [-Math.cos(k * 1.05) * .48, -Math.sin(k * 1.05) * .48, 0], .012);
  }
  for (const [a, b] of [[[-.78, .55, 0], [-.05, .5, 0]], [[-.05, .5, 0], [-.3, 1.25, 0]], [[-.25, 1.1, 0], [.55, 1.15, 0]], [[-.05, .5, 0], [.55, 1.05, 0]], [[-.78, .55, 0], [-.28, 1.1, 0]], [[.78, .55, 0], [.52, 1.35, 0]]]) barra(g, marco, a, b, .045);
  caja(g, '#26302b', -.32, 1.3, 0, .36, .08, .18); barra(g, oscuro, [.55, 1.38, -.28], [.55, 1.38, .28], .035);
  barra(g, polera, [-.28, 1.45, 0], [.2, 2.02, 0], .21); for (const z of [-.22, .22]) barra(g, polera, [.16, 1.95, z], [.52, 1.42, z * 1.1], .065);
  esfera(g, piel, .36, 2.28, 0, .17); esfera(g, lam(casco), .34, 2.36, 0, .21, .75);
  for (const s of [-1, 1]) { const m = new T.Mesh(new T.CylinderGeometry(.08, .07, 1, 6), oscuro), n = new T.Mesh(new T.CylinderGeometry(.065, .055, 1, 6), piel); m.castShadow = n.castShadow = true; g.add(m, n); piernas.push([m, n, s]); }
  const luz = new T.Mesh(new T.ConeGeometry(1.1, 6, 12, 1, true), new T.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }));
  luz.rotation.z = Math.PI / 2 - .1; luz.position.set(3.7, .9, 0); g.add(luz);
  g.scale.setScalar(1.15); esc.add(g);
  const A = new T.Vector3(), B = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
  const tramo = (m, a, b) => { A.set(...a); B.set(...b); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.y = A.distanceTo(B); m.quaternion.setFromUnitVectors(Y, B.sub(A).normalize()); };
  const pose = d => { const f = -d / .6; ruedas.forEach(r => r.rotation.z = f); for (const [m, n, s] of piernas) { const a = f * .45 + (s > 0 ? Math.PI : 0), px = -.05 + Math.cos(a) * .2, py = .5 + Math.sin(a) * .2; const kx = lerp(-.28, px, .5) + .3, ky = lerp(1.35, py, .5) + .12; tramo(m, [-.28, 1.38, s * .1], [kx, ky, s * .12]); tramo(n, [kx, ky, s * .12], [px, py, s * .13]); } };
  pose(0); return { g, pose, luz };
}
function caminante(color, moch) {
  const g = new T.Group(), polera = lam(color), p = []; barra(g, polera, [0, 1.05, 0], [.05, 1.7, 0], .22); esfera(g, piel, .1, 2.02, 0, .17);
  const ala = new T.Mesh(new T.CylinderGeometry(.3, .32, .05, 10), lam('#e2ad6b')); ala.position.set(.1, 2.13, 0); g.add(ala); esfera(g, lam('#e2ad6b'), .1, 2.16, 0, .17, .8);
  caja(g, moch, -.27, 1.42, 0, .3, .62, .42); barra(g, polera, [.05, 1.6, .24], [.42, 1.25, .28], .06); barra(g, piel, [.05, 1.6, -.24], [.3, 1.15, -.28], .06); barra(g, oscuro, [.44, 1.35, .28], [.55, 0, .3], .025);
  for (const s of [-1, 1]) { const h = new T.Group(); h.position.set(0, 1.05, s * .11); barra(h, oscuro, [0, 0, 0], [0, -1.02, 0], .085); g.add(h); p.push(h); }
  esc.add(g); return { g, paso: f => p.forEach((h, i) => h.rotation.z = Math.sin(f + i * Math.PI) * .45) };
}
const pelo = [ciclista('#e8562a', '#f6ecd6'), ciclista('#2f8f86', '#f08a24'), ciclista('#f2c230', '#1d4a3a'), ciclista('#d9476a', '#f6ecd6'), ciclista('#3a6fb0', '#f2c230')];
const enPuente = [ciclista('#f2c230', '#f6ecd6'), ciclista('#2f8f86', '#f08a24')];
const cam1 = [caminante('#e8562a', '#1d4a3a'), caminante('#2f8f86', '#d9476a'), caminante('#f2c230', '#3a6fb0')], cam2 = [caminante('#d9476a', '#2f8f86'), caminante('#3a6fb0', '#e8562a'), caminante('#f2c230', '#1d4a3a')];
[[2.4, 1.6, 2.6], [-2.2, 1.8, .5], [3.4, -.4, 3.4]].forEach(([dx, dz, r], i) => { const x = GIG[0] + dx, z = GIG[1] + dz, g = cam2[i].g; g.position.set(x, suelo(x, z), z); g.rotation.y = r; });

// Aves
const aves = []; { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([.35, 0, 0, -.35, 0, 0, -.1, 0, 1.5], 3)); g.computeVertexNormals(); const m = new T.MeshBasicMaterial({ color: '#fffaf0', side: T.DoubleSide }), n = new T.MeshBasicMaterial({ color: '#2b2f2c', side: T.DoubleSide });
  for (let i = 0; i < 16; i++) { const a = new T.Group(), k = i < 10 ? m : n, d = new T.Mesh(g, k), e = new T.Mesh(g, k); e.scale.z = -1; a.add(d, e); a.scale.setScalar(i < 10 ? .75 : 1.3); esc.add(a); aves.push({ a, d, e, c: i < 10 ? [-50, 5, 14] : [GIG[0], Y_G + 8, GIG[1] - 14], r: i < 10 ? az(7, 17) : az(12, 24), f: az(0, 6.28), h: az(0, 5), v: az(.2, .34) }); } }
// Nubes
const nubes = []; for (let i = 0; i < 11; i++) { const g = new T.Group(), m = new T.MeshLambertMaterial({ color: '#fff', emissive: '#5a5550', flatShading: true, fog: false, transparent: true, opacity: .92 }); for (let k = 0; k < 5; k++) { const s = new T.Mesh(new T.IcosahedronGeometry(az(5, 10), 1), m); s.position.set((k - 2) * 8, az(-1, 3), az(-4, 4)); s.scale.y = .55; g.add(s); } g.position.set(-260 + i * 52, az(88, 128), az(-230, -130)); esc.add(g); nubes.push([g, m]); }

// ---------- Cielo ----------
const uC = { arr: { value: col('#fff') }, aba: { value: col('#fff') }, sol: { value: new T.Vector3() }, cs: { value: col('#fff') } };
const cielo = new T.Mesh(new T.SphereGeometry(1000, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: uC,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 arr,aba,sol,cs;varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=mix(aba,arr,pow(clamp(n.y*1.7,0.,1.),.7));float s=dot(n,normalize(sol));c=mix(c,cs,smoothstep(.75,1.,s)*.45);c=mix(c,cs,smoothstep(.9945,.9952,s));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' }));
cielo.frustumCulled = false; esc.add(cielo);
const disco = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill(); return new T.CanvasTexture(c); })();
const puntos = (n, f, c, s, at) => { const p = []; for (let i = 0; i < n; i++) p.push(...f(i)); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const o = new T.Points(g, new T.PointsMaterial({ map: disco, color: c, size: s, sizeAttenuation: at, transparent: true, opacity: 0, fog: false, depthWrite: false })); o.frustumCulled = false; esc.add(o); return o; };
const estrellas = [puntos(1100, () => { const a = az(0, 6.28), y = az(.03, 1), r = Math.sqrt(1 - y * y); return [Math.cos(a) * r * 900, y * 900, Math.sin(a) * r * 900]; }, '#fff8e6', 1.7, false), puntos(130, () => { const a = az(0, 6.28), y = az(.05, 1), r = Math.sqrt(1 - y * y); return [Math.cos(a) * r * 900, y * 900, Math.sin(a) * r * 900]; }, '#ffe9bd', 3.4, false)];
const pueblo = puntos(210, i => { const x = i < 90 ? az(170, 226) : az(-190, 120), z = az(-20, 46); return [x, suelo(x, z) + 1.2, z]; }, '#ffc56b', .9, true);

// ---------- Luces ----------
const hemi = new T.HemisphereLight('#fff', '#8a7a55', .6), sol = new T.DirectionalLight('#fff', 1);
sol.castShadow = true; sol.shadow.mapSize.setScalar(chico ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 10, far: 330 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .5; esc.add(hemi, sol, sol.target);

// ---------- Guion: cámara y hora del día en cada parada ----------
const Yc = suelo(150, caminoZ(150)), k = (cam, mira, bici, arr, aba, luz, int, amb, dir, disco, noche = 0) => ({ cam, mira, bici, arr: col(arr), aba: col(aba), luz: col(luz), int, amb, dir, disco, noche });
const G = [
  k([-162, 6, 15], [-118, 9, -9], -128, '#79b8c4', '#ffd9a0', '#ffd2a0', 1.05, .62, [-.55, .5, .7], [.93, .2, -.3]),
  k([-101, 3.6, 1.5], [-113, 3.1, -6.5], -109, '#6fb6c9', '#fde0b0', '#ffdaac', 1.08, .64, [.3, .6, .7], [.3, 1, -.4]),
  k([-103, 5, 7], [-86, 4.6, -12], -88, '#69b4cc', '#fbe6bd', '#ffe2b8', 1.1, .66, [-.5, .75, .6], [.3, 1, -.4]),
  k([-70, 9, 32], [-50, 2, 6], -46, '#58aed2', '#dff0e6', '#fff0d2', 1.1, .7, [-.3, 1, .5], [0, 1, .1]),
  k([-19, 8.5, -21], [-30, 9.5, -49], -6, '#4fa9d6', '#d9eeec', '#fff4dc', 1.15, .7, [.35, 1, .6], [0, 1, .1]),
  k([GIG[0] + 13, Y_G + 7, GIG[1] + 17], [GIG[0], Y_G + 1, GIG[1]], 40, '#3f9bd0', '#d3e8ea', '#fff2d4', 1.15, .68, [.6, .8, .55], [.4, 1, .1]),
  k([88, 8.5, PZ - 19], [PX, 4.4, PZ], 97, '#6aaac4', '#ffe0a6', '#ffd796', 1.15, .6, [-.35, .62, -.55], [.9, .75, .1]),
  k([134, Yc + 5, caminoZ(134) + 11], [152, Yc + 3.4, caminoZ(150) - 1], 147, '#5b5a8c', '#ff9d52', '#ff9a55', .95, .5, [.72, .34, .5], [.95, .17, -.2], .12),
  k([126, Yc + 13, 14], [165, Yc + 19, -16], 160, '#0d1c3a', '#38456b', '#9db4e8', .3, .3, [.4, .8, .4], [.9, -.35, -.5], 1)
];
const cv = c => new T.CatmullRomCurve3(G.map(g => new T.Vector3(...g[c])), false, 'centripetal');
const mezcla = (c, i, t, o) => o.set(...[0, 1, 2].map(n => lerp(G[i][c][n], G[i + 1][c][n], t)));
const punto = (curva, i, t, o) => curva.getPoint((i + t) / (G.length - 1), o);
const cCam = cv('cam'), cMira = cv('mira'), vC = new T.Vector3(), vM = new T.Vector3(), vD = new T.Vector3();

let W = 0, H = 0;
function ajustar() {
  W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
  R.setPixelRatio(dpr); R.setSize(W, H, false); cam.aspect = W / H; cam.fov = W < H ? 62 : 48; cam.updateProjectionMatrix();
}
let p = avance(), rx = 0, ry = 0, mx = 0, my = 0, ult = 0, lento = 0;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } }, { passive: true });

function dibujar(t, dt) {
  const meta = quieto.matches ? Math.round(avance()) : avance();
  p = quieto.matches || Math.abs(meta - p) < .0004 ? meta : lerp(p, meta, 1 - Math.exp(-dt * 4.5));
  const i = Math.min(p | 0, G.length - 2), f = p - i, a = G[i], b = G[i + 1], s = quieto.matches ? 0 : t;
  reloj.value = s;
  // cámara
  punto(cCam, i, f, vC); punto(cMira, i, f, vM);
  rx = lerp(rx, quieto.matches ? 0 : mx, .05); ry = lerp(ry, quieto.matches ? 0 : my, .05);
  vD.subVectors(vM, vC); vC.x += -vD.z * rx * .22; vC.z += vD.x * rx * .22; vC.y -= ry * 4;
  if (W < H) vC.addScaledVector(vD, -.22);
  vC.y = Math.max(vC.y, suelo(vC.x, vC.z) + 2.4); cam.position.copy(vC); cam.lookAt(vM);
  const ini = clamp(1 - p), ancho = W > 820; // deja libre el lugar del texto
  cam.setViewOffset(W, H, ancho ? -W * .16 * (1 - ini * .6) * (1 - paso(7, 8, p)) : 0, ancho ? 0 : H * lerp(.2, -.14, ini), W, H);
  // hora del día
  uC.arr.value.lerpColors(a.arr, b.arr, f); uC.aba.value.lerpColors(a.aba, b.aba, f); esc.fog.color.copy(uC.aba.value).lerp(uC.arr.value, .25);
  uC.cs.value.set(p > 5.5 ? '#ffd27a' : '#ffa23e').lerp(uC.aba.value, paso(7, 7.8, p)); mezcla('disco', i, f, uC.sol.value); cielo.position.copy(vC);
  sol.color.lerpColors(a.luz, b.luz, f); sol.intensity = 1.55 * lerp(a.int, b.int, f); hemi.intensity = 1.25 * lerp(a.amb, b.amb, f); hemi.color.copy(uC.arr.value).lerp(sol.color, .6);
  sol.target.position.copy(vM); mezcla('dir', i, f, vD); sol.position.copy(vM).addScaledVector(vD.normalize(), 160);
  const n = lerp(a.noche, b.noche, f); estrellas.forEach(e => { e.material.opacity = n * n; e.position.set(vC.x, 0, vC.z); }); pueblo.material.opacity = n;
  nubes.forEach(([g, m], j) => { m.opacity = .92 * (1 - n * .85); g.position.x = -260 + (j * 52 + s * .8) % 572; });
  // pelotón
  const xb = lerp(a.bici, b.bici, f) + (quieto.matches ? 0 : Math.sin(t * .35) * 1.2);
  pelo.forEach((c, j) => { const x = xb - j * 3.3, d = .4, l = j % 2 ? .55 : -.5, y = suelo(x, caminoZ(x)), y1 = suelo(x + 1, caminoZ(x + 1)), y0 = suelo(x - 1, caminoZ(x - 1)); c.g.position.set(x, Math.max(y, (y0 + y1) / 2) + .2, caminoZ(x) + l); c.g.rotation.set(0, -Math.atan2(caminoZ(x + d) - caminoZ(x - d), 2 * d), Math.atan2(y1 - y0, 2), 'YXZ'); c.pose(x + s * 3); c.luz.material.opacity = n * .16; });
  enPuente.forEach((c, j) => { const u = ((s * .045 + j * .16 + .42) % 1) * 24 - 12; c.g.position.set(PX, tablero(u) + .1, PZ + u); c.g.rotation.y = -Math.PI / 2; c.pose(u); });
  cam1.forEach((c, j) => { const u = .62 + j * .13 + Math.sin(s * .12) * .07, q = sendaC.getPointAt(u), h = sendaC.getTangentAt(u), v = Math.cos(s * .12) < 0 ? Math.PI : 0; c.g.position.set(q.x, suelo(q.x, q.z), q.z); c.g.rotation.y = Math.atan2(-h.z, h.x) + v; c.paso(s * 5 + j); });
  aves.forEach(({ a: v, d, e, c, r, f: q, h, v: w }) => { const g = q + s * w; v.position.set(c[0] + Math.cos(g) * r, c[1] + h, c[2] + Math.sin(g) * r); v.rotation.y = -g - Math.PI / 2; const al = Math.sin(s * 6 + q * 5) * .5; d.rotation.x = -al; e.rotation.x = al; });
  R.render(esc, cam);
}
function cuadro(ms) {
  requestAnimationFrame(cuadro);
  if ($('#que-hacemos').getBoundingClientRect().top < -10 || perdido) { ult = ms; return; } // el valle ya no se ve
  const dt = Math.min((ms - ult) / 1000, .1); ult = ms;
  // si el equipo va justo, baja la resolución
  lento = dt > .032 ? lento + 1 : Math.max(0, lento - 1); if (lento > 45 && dpr > .8) { dpr = Math.max(.75, dpr * .8); lento = 0; ajustar(); }
  dibujar(ms / 1000, dt);
}
ajustar(); new ResizeObserver(ajustar).observe(canvas);
dibujar(0, 0); canvas.classList.add('listo');
requestAnimationFrame(cuadro);
}
}
