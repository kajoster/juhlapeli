// Palikkasarja: kaikki 3D-mallit kootaan tässä pyöristetyistä laatikoista, lieriöistä ja kuutioista.
// Samaa pintaa olevat osat yhdistetään yhdeksi verkoksi, joten isokin juhlapaikka piirtyy muutamalla piirtokutsulla puhelimellakin.
import * as T from '../vendor/three.min.js';
import {valaise} from './valot.js';
export const V = {keltainen: '#ffd21f', sininen: '#2277ea', vihrea: '#3fae3a', pinkki: '#e23fd2', tumma: '#1c2140'};
export const arpa = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const siemen = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);

// --- Pikselipinnat: 32 × 32 pikseliä = 2 × 2 palikkaa. Harmaasävy kerrotaan palikan värillä. ---
const N = 32, PINNAT = {
  sileä: (x, y, r) => .95 + r() * .05,
  tussi: (x, y, r) => [1, .97, .9, 1, .94, .87, 1, .96][(x * 3 + y + (r() * 2 | 0)) >> 1 & 7] + r() * .03,
  lauta: (x, y, r, m) => y % 8 === 0 ? .55 : (x + (y >> 3) * 11) % 32 === 0 ? .6 : .8 + m[y * 7 % 32] * .14 + r() * .07 - ((x + (y >> 3) * 11) % 32 < 2 && y % 8 === 3 ? .25 : 0),
  kuori: (x, y, r, m) => .62 + m[x] * .3 + r() * .1 - (r() < .06 ? .2 : 0),
  lehti: (x, y, r) => { const v = r(); return v < .1 ? -1 : v < .3 ? .55 : v < .6 ? .75 : v < .9 ? .92 : 1.12; },
  ruoho: (x, y, r) => { const v = r(); return v < .12 ? .78 : v < .4 ? .87 : v < .8 ? .94 : 1.02; },
  lumi: (x, y, r) => r() < .05 ? .86 : .95 + r() * .05,
  hiekka: (x, y, r) => .86 + r() * .14,
  tiili: (x, y, r) => y % 8 === 0 || (x + (y >> 3 & 1) * 8) % 16 === 0 ? .62 : .84 + r() * .12 + (y % 8 === 1 ? .06 : 0),
  paanu: (x, y, r) => { const q = y % 8, k = (x + (y >> 3 & 1) * 4) % 8; return q === 7 || (k === 0 && q > 1) ? .66 : .84 + (7 - q) * .02 + r() * .06; },
  kangas: (x, y, r) => (x + y) % 2 ? .9 + r() * .05 : .98,
  olki: (x, y, r, m) => .68 + m[(x + (y >> 4) * 5) % 32] * .32 + r() * .06 - (y % 16 === 0 ? .25 : 0),
  nuppi: (x, y, r) => { const a = x % 16 - 7.5, b = y % 16 - 7.5, d = Math.hypot(a, b); return d < 5 ? (a + b < -4 ? 1.1 : 1) : d < 6 ? (a + b > 0 ? .7 : .9) : .9 + r() * .02; }
};
function kivitys() { // epäsäännölliset mukulakivet, saumattomasti toistuvat
  const r = arpa(9), p = Array.from({length: 22}, () => [r() * N, r() * N, .74 + r() * .3]);
  return (x, y, q) => { let a = 99, b = 99, v = 1; for (const [px, py, s] of p) { const dx = Math.min(Math.abs(px - x), N - Math.abs(px - x)), dy = Math.min(Math.abs(py - y), N - Math.abs(py - y)), d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; v = s; } else if (d < b) b = d; } return b - a < 1 ? .66 : v + q() * .07 - (b - a < 2 ? .1 : 0); };
}
PINNAT.kivi = kivitys();
const kuvat = {};
export function pinta(nimi) {
  if (kuvat[nimi]) return kuvat[nimi];
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), r = arpa(siemen(nimi)), m = Array.from({length: N}, r);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = PINNAT[nimi](x, y, r, m), i = (y * N + x) * 4, q = Math.max(0, Math.min(255, Math.abs(v) * (nimi === 'tussi' ? 252 : 228))); im.data[i] = im.data[i + 1] = im.data[i + 2] = v < 0 ? 90 : q; im.data[i + 3] = v < 0 ? 0 : 255; }
  g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.NearestFilter; t.anisotropy = 4; t.colorSpace = T.SRGBColorSpace; return kuvat[nimi] = t;
}
const aineet = {};
export function aine(nimi) {
  return aineet[nimi] ||= nimi === 'valo' ? new T.MeshBasicMaterial({vertexColors: true}) : valaise(new T.MeshPhongMaterial({vertexColors: true, map: pinta(nimi), color: '#ffffff', shininess: nimi === 'sileä' || nimi === 'nuppi' ? 60 : 12, specular: nimi === 'sileä' || nimi === 'nuppi' ? '#444444' : '#111111', alphaTest: nimi === 'lehti' ? .5 : 0, side: nimi === 'lehti' ? T.DoubleSide : 0}));
}

// --- Perusmuodot. Annetut mitat ovat valmiita mittoja, joten pyöristys ja pinta pysyvät samankokoisina kaikessa. ---
const muodot = new Map(), muoto = (k, f) => { let g = muodot.get(k); if (!g) { g = f(); if (g.index) g = g.toNonIndexed(); kuvioi(g); muodot.set(k, g); } return g; };
function kuvioi(g) { // pinnan kuva jokaisen kolmion suunnan mukaan
  const p = g.attributes.position.array, n = g.attributes.normal.array, uv = new Float32Array(p.length / 3 * 2);
  for (let i = 0, j = 0; i < p.length; i += 9, j += 6) {
    const a = [0, 1, 2].map(q => Math.abs(n[i + q] + n[i + 3 + q] + n[i + 6 + q])), k = a[1] >= a[0] && a[1] >= a[2] ? 1 : a[0] > a[2] ? 0 : 2;
    for (let q = 0; q < 3; q++) { const x = p[i + q * 3], y = p[i + q * 3 + 1], z = p[i + q * 3 + 2]; uv[j + q * 2] = (k === 0 ? z : x) / 2; uv[j + q * 2 + 1] = (k === 1 ? z : y) / 2; }
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
}
const O = {}, vari = new T.Color(), E0 = new T.Euler(), Q0 = new T.Quaternion(), P0 = new T.Vector3(), S1 = new T.Vector3(1, 1, 1), M0 = new T.Matrix4(), v3 = new T.Vector3();
const f2 = n => Math.round(n * 100) / 100;
export class Sarja {
  constructor() { this.osat = {}; this.hehkut = []; this.m = new T.Matrix4(); }
  // siirrä: kaikki f:n sisällä tehty päätyy annettuun paikkaan, kiertoon (y) ja kokoon
  s(x, y, z, ry, koko, f) { const old = this.m; this.m = old.clone().multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(koko, koko, koko))); f(this); this.m = old; return this; }
  lisaa(g, c, x, y, z, o = O) {
    const t = o.t || 'sileä', a = this.osat[t] ||= {p: [], n: [], c: [], u: []};
    M0.compose(P0.set(x, y, z), Q0.setFromEuler(E0.set(o.rx || 0, o.ry || 0, o.rz || 0)), S1).premultiply(this.m); vari.set(c);
    const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array;
    for (let i = 0; i < p.length; i += 3) { v3.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(M0); a.p.push(v3.x, v3.y, v3.z); v3.set(n[i], n[i + 1], n[i + 2]).transformDirection(M0); a.n.push(v3.x, v3.y, v3.z); a.c.push(vari.r, vari.g, vari.b); }
    for (const q of u) a.u.push(q); return this;
  }
  // laatikko: leveys, korkeus, syvyys, väri, x, POHJAN y, z. o = {t: pinta, r: pyöristys, rx, ry, rz, ylös: kapeneminen ylöspäin 0–1}
  b(w, h, d, c, x = 0, y = 0, z = 0, o = O) {
    w = f2(w); h = f2(h); d = f2(d); const r = o.r ?? (o.t === 'lehti' || o.t === 'ruoho' || o.t === 'kuori' ? 0 : Math.min(.09, Math.min(w, h, d) * .22)), k = o.k ?? 1;
    const g = muoto(`b${w},${h},${d},${r},${k}`, () => { const g = r > .015 ? new T.RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d); if (k !== 1) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = 1 + (k - 1) * (p.getY(i) / h + .5); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } g.computeVertexNormals(); } return g; });
    return this.lisaa(g, c, x, y + h / 2, z, o);
  }
  // lieriö tai kartio: säde ylhäällä, säde alhaalla, korkeus, väri, x, POHJAN y, z. o.n = särmien määrä
  l(ra, rb, h, c, x = 0, y = 0, z = 0, o = O) { ra = f2(ra); rb = f2(rb); h = f2(h); const n = o.n || 10; return this.lisaa(muoto(`l${ra},${rb},${h},${n}`, () => new T.CylinderGeometry(ra, rb, h, n)), c, x, y + h / 2, z, o); }
  // pallo: säde, väri, KESKIPISTE
  p(r, c, x = 0, y = 0, z = 0, o = O) { r = f2(r); return this.lisaa(muoto(`p${r},${o.n || 9}`, () => new T.SphereGeometry(r, o.n || 9, o.n ? o.n * .7 | 0 : 6)), c, x, y, z, o); }
  // rengas: säde, paksuus, väri, KESKIPISTE (seisoo pystyssä, rx: π/2 makaamaan)
  o(R, r, c, x = 0, y = 0, z = 0, o = O) { return this.lisaa(muoto(`o${R},${r},${o.kaari || 0}`, () => new T.TorusGeometry(R, r, 5, 22, o.kaari || 6.2832)), c, x, y, z, o); }
  // palikkakuva: rivit merkkejä, paletti {merkki: väri}, yhden palikan koko, keskikohdan x, POHJAN y, z
  kuva(rivit, pal, q, x, y, z, o = O) { const d = o.d || q; rivit.forEach((r, j) => [...r].forEach((m, i) => { if (pal[m]) { const u = (i - (r.length - 1) / 2) * q, a = o.ry || 0; this.b(q, q, d, pal[m], x + u * Math.cos(a), y + (rivit.length - 1 - j) * q, z - u * Math.sin(a), {r: q * .12, ...o}); } })); return this; }
  // kuutioista koottu möhkäle: sisällä(x, y, z) kertoo värin tai tyhjän; vain näkyvä kuori tehdään. (x, y, z) = keskipiste
  vox(rx, ry, rz, q, x, y, z, f, o = O) {
    const c = (a, b, d) => { const e = (a / rx) ** 2 + (b / ry) ** 2 + (d / rz) ** 2; return e <= 1 ? f(a / rx, b / ry, d / rz) : null; }, A = Math.ceil(rx), B = Math.ceil(ry), D = Math.ceil(rz);
    for (let a = -A; a <= A; a++) for (let b = -B; b <= B; b++) for (let d = -D; d <= D; d++) { const v = c(a, b, d); if (v && !(c(a + 1, b, d) && c(a - 1, b, d) && c(a, b + 1, d) && c(a, b - 1, d) && c(a, b, d + 1) && c(a, b, d - 1))) this.b(q, q, q, v, x + a * q, y + (b - .5) * q, z + d * q, {r: 0, ...o}); }
    return this;
  }
  valo(x, y, z, c = '#ffd27a', koko = 2.4) { v3.set(x, y, z).applyMatrix4(this.m); this.hehkut.push([v3.x, v3.y, v3.z, c, koko]); return this; }
  // lamppu = kirkas palikka ja hehku sen ympärillä
  lamppu(x, y, z, c = '#ffe08a', r = .16, koko = 1.6) { this.b(r * 2, r * 2, r * 2, c, x, y - r, z, {t: 'valo'}); return this.valo(x, y, z, c, koko); }
  tee(varjo = true) {
    const g = new T.Group();
    for (const [t, a] of Object.entries(this.osat)) { const q = new T.BufferGeometry(); for (const [n, k, s] of [['position', 'p', 3], ['normal', 'n', 3], ['color', 'c', 3], ['uv', 'u', 2]]) q.setAttribute(n, new T.BufferAttribute(new Float32Array(a[k]), s)); const m = new T.Mesh(q, aine(t)); m.castShadow = varjo && t !== 'valo'; m.receiveShadow = t !== 'valo'; g.add(m); }
    if (this.hehkut.length) g.add(hehkut(this.hehkut)); return g;
  }
}
let pehmea;
function hehkut(l) {
  if (!pehmea) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(.25, 'rgba(255,255,255,.28)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); pehmea = new T.CanvasTexture(c); }
  const g = new T.BufferGeometry(), p = [], c = [], s = []; for (const [x, y, z, v, k] of l) { p.push(x, y, z); vari.set(v); c.push(vari.r, vari.g, vari.b); s.push(k); }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('vari', new T.BufferAttribute(new Float32Array(c), 3)); g.setAttribute('koko', new T.BufferAttribute(new Float32Array(s), 1));
  const m = new T.Points(g, new T.ShaderMaterial({uniforms: {kuva: {value: pehmea}, h: hehkuKorkeus, voima: hehkuVoima}, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'attribute vec3 vari;attribute float koko;varying vec3 c;uniform float h;void main(){c=vari;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_Position.z-=koko*.008*projectionMatrix[2][2]*-94.;gl_PointSize=min(500.,koko*h);}',
    fragmentShader: 'uniform sampler2D kuva;uniform float voima;varying vec3 c;void main(){gl_FragColor=vec4(c,texture2D(kuva,gl_PointCoord).a*voima);}'})); m.frustumCulled = false; m.layers.set(1); return m;
}
export const hehkuKorkeus = {value: 30}, hehkuVoima = {value: 1};
export const purku = g => g.traverse(m => { if (m.geometry) m.geometry.dispose(); });

export const FONTTI = Object.fromEntries(Object.entries({' ': '000000000000000', 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111', A: '010101111101101', I: '111010010010111', L: '100100100100111', M: '101111111101101', O: '111101101101111', S: '111100111001111'}).map(([k, v]) => [k, v.match(/.../g)]));
export function teksti(k, s, q, x, y, z, varit, o) { [...s].forEach((m, i) => k.kuva(FONTTI[m].map(r => r.replace(/0/g, ' ')), {1: varit[i % varit.length]}, q, x + (i - (s.length - 1) / 2) * q * 4, y, z, o)); }

// --- Juhlija, tussipiirroksen mukaan: iso kellomainen huppupää, otsalla soikea LIFE-merkki, viivasilmät,
// viivasuu, neliövartalo, vihreät kädet ja yksi leveä jalkapalikka. Pään päällä leijuu neljä palloa. ---
export const ASUT = [
  {nimi: 'Keltainen', paa: V.keltainen, vartalo: V.sininen, raajat: V.vihrea}, {nimi: 'Sininen', paa: '#3f8ff5', vartalo: V.keltainen, raajat: V.vihrea},
  {nimi: 'Vihreä', paa: '#5cc452', vartalo: V.pinkki, raajat: V.sininen}, {nimi: 'Pinkki', paa: '#f062e2', vartalo: V.sininen, raajat: V.keltainen}
];
export const PALLOT = [V.keltainen, V.sininen, V.vihrea, V.pinkki];
let merkki;
function merkkiKuva() {
  if (merkki) return merkki; const c = document.createElement('canvas'); c.width = 128; c.height = 72; const g = c.getContext('2d');
  g.fillStyle = '#16181f'; g.beginPath(); g.ellipse(64, 36, 63, 35, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(64, 36, 52, 25, 0, 0, 7); g.fill();
  g.fillStyle = '#16181f'; g.font = '32px Lilita,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LIFE', 64, 38);
  merkki = new T.CanvasTexture(c); merkki.colorSpace = T.SRGBColorSpace; merkki.anisotropy = 4; return merkki;
}
const osat = new Map();
const osa = (k, f) => { if (!osat.has(k)) { const s = new Sarja(); f(s); osat.set(k, s); } return osat.get(k).valmis ||= osat.get(k).tee(); };
const kopio = g => { const q = new T.Group(); for (const m of g.children) { const n = new T.Mesh(m.geometry, m.material); if (m.isPoints) continue; n.castShadow = m.castShadow; n.receiveShadow = m.receiveShadow; q.add(n); } return q; };
export const kopioi = (k, f) => kopio(osa(k, f));
let merkkiAine, palloAine;
export function hahmo(asu = 0, hattu, pallot = true) { // asu = pelaajan värin numero tai oma {nimi, paa, vartalo, raajat, lisa}
  const A = asu.nimi ? asu : ASUT[asu] || ASUT[0], g = new T.Group(), t = {t: 'tussi'}, runko = new T.Group(); g.add(runko); asu = A.nimi;
  const jalka = kopioi('j' + asu, k => { k.b(.66, .74, .5, A.raajat, 0, 0, 0, t); k.b(.74, .16, .66, '#2a6e2b', 0, 0, .06); });
  const vartalo = kopioi('v' + asu, k => { k.b(1.22, .98, .72, A.vartalo, 0, .7, 0, {...t, k: .86}); k.b(1.24, .1, .74, '#17326e', 0, .7, 0); });
  const paa = kopioi('p' + asu, k => {
    k.b(2.06, 1.72, 1.5, A.paa, 0, 0, 0, {...t, k: .68, r: .2}); // kellomainen huppu
    k.b(1.5, .46, 1.22, A.paa, 0, 1.55, .04, {...t, r: .2}); // paksu reunus otsan päällä
    k.b(.13, .42, .08, V.tumma, -.2, .82, .7, {rx: -.14, r: .03}); k.b(.13, .42, .08, V.tumma, .26, .82, .7, {rx: -.14, r: .03}); k.b(.78, .09, .08, V.tumma, .04, .36, .78, {rx: -.14, r: .02}); A.lisa?.(k);
  });
  merkkiAine ||= new T.MeshBasicMaterial({map: merkkiKuva(), transparent: true, alphaTest: .4}); const m = new T.Mesh(new T.PlaneGeometry(.82, .46), merkkiAine); m.position.set(0, 1.78, .665); if (!A.lisa) paa.add(m);
  paa.position.y = 1.62;
  const kasi = s => { const q = kopioi(`k${asu}${s}`, k => { k.b(.34, .4, .36, A.raajat, 0, -.3, 0, t); k.b(.28, .72, .3, A.raajat, s * .05, -.86, 0, t); k.b(.34, .24, .36, A.raajat, s * .06, -1.02, 0, t); }); q.position.set(s * .72, 1.6, 0); return q; };
  const haarat = kopioi('t' + asu, k => { for (const s of [-1, 1]) { k.b(.4, .9, .46, A.raajat, s * .52, -.12, 0, {...t, rz: s * .6}); k.b(.5, .18, .62, '#2a6e2b', s * .8, -.2, .06, {rz: s * .6}); } }); haarat.visible = false; // jalat levällään tähtihypyssä
  const va = kasi(-1), oi = kasi(1); runko.add(jalka, haarat, vartalo, paa, va, oi);
  let korkeus = 0; if (hattu) { const h = kopioi('h' + hattu.nimi, hattu.f); h.position.set(0, 1.98, .02); paa.add(h); for (const m of h.children) { m.geometry.computeBoundingBox(); korkeus = Math.max(korkeus, m.geometry.boundingBox.max.y); } }
  if (A.selka) runko.add(kopioi('s' + A.selka.id, A.selka.f));
  const pal = []; if (pallot) { palloAine ||= PALLOT.map(c => new T.MeshPhongMaterial({color: c, shininess: 80, specular: '#666666', emissive: c, emissiveIntensity: .25})); const pg = muoto('pallo', () => new T.SphereGeometry(.17, 10, 8)); for (let i = 0; i < 4; i++) { const q = new T.Mesh(pg, palloAine[i]); q.position.set((i - 1.5) * .46, 5, 0); g.add(q); pal.push(q); } }
  return Object.assign(g, {runko, paa, va, oi, jalka, haarat, vartalo, pallot: pal, palloY: 3.98 + korkeus});
}
// Liikkeet. s = {v: nopeus 0–1, ilmassa, tanssi, tahtihyppy: 0–1, t: aika, lataus: palloja jäljellä}
export function liikuta(h, s) {
  const t = s.t, k = s.v, hyppy = Math.abs(Math.sin(t * 11)) * k; let y = 0, vino = 0, kaar = 0, a = Math.sin(t * 11) * .9 * k, b = -a, sivu = .1 + Math.sin(t * 2) * .03, ny = 0, pr = 1;
  if (s.ilmassa) { a = b = -2.7; sivu = .3; pr = 1.06; } else if (s.tanssi) {
    const q = t * 8.4, laji = s.tanssi; y = Math.abs(Math.sin(q)) * .28; pr = 1 + Math.sin(q * 2) * .05;
    if (laji === 1) { a = -2.4 + Math.sin(q) * .7; b = -2.4 - Math.sin(q) * .7; kaar = Math.sin(q) * .16; ny = Math.sin(q) * .3; } else if (laji === 2) { a = b = -1.4 + Math.sin(q * 2) * .5; ny = t * 6; } else { sivu = 1.3 + Math.sin(q) * .5; a = b = 0; kaar = Math.sin(q) * .24; vino = Math.sin(q * 2) * .08; }
  } else { y = hyppy * .34; vino = k * .13; pr = 1 + Math.sin(t * 22) * .04 * k + Math.sin(t * 2.4) * .012; }
  h.haarat.visible = !!s.tahtihyppy; h.jalka.visible = !s.tahtihyppy; if (s.tahtihyppy) { a = b = 0; sivu = 2.3; vino = 0; y = .3; }
  h.runko.position.y = y; h.runko.rotation.set(vino, ny, kaar); h.runko.scale.set(1 / Math.sqrt(pr), pr, 1 / Math.sqrt(pr)); h.jalka.rotation.x = k * Math.sin(t * 11) * .35; h.va.rotation.set(a, 0, -sivu); h.oi.rotation.set(b, 0, sivu); h.paa.rotation.set(-vino * .5, 0, -kaar * .7);
  h.pallot.forEach((p, i) => { const on = i < (s.lataus ?? 4); p.position.y = h.palloY + y + Math.sin(t * 3 + i * .9) * .07; const q = on ? 1 : .35; p.scale.setScalar(p.scale.x + (q - p.scale.x) * .2); });
}
// Mököttäjä: harmaa palikkapilvi, joka ei tykkää juhlista
export function mokottaja(iloinen) {
  const g = new T.Group(), b = kopioi(iloinen ? 'mokilo' : 'mok', k => {
    k.vox(4.4, 3.2, 3.2, .36, 0, 1.75, 0, (x, y, z) => iloinen ? (y > .3 ? '#ffe98a' : y > -.2 ? '#ff9ae0' : '#8fd8ff') : y > .3 ? '#b4bacd' : y > -.4 ? '#969db4' : '#7a8099', {t: 'kangas'}); k.b(.5, .5, .5, '#5d6279', -.5, 0, 0, {t: 'kangas'}); k.b(.5, .5, .5, '#5d6279', .5, 0, 0, {t: 'kangas'});
    for (const s of [-1, 1]) { k.b(.42, .42, .1, '#fff', s * .42, 1.75, 1.22); k.b(.18, .22, .1, V.tumma, s * .36, 1.78, 1.28); if (!iloinen) k.b(.6, .15, .14, V.tumma, s * .42, 2.2, 1.24, {rz: s * .4}); }
    k.b(.6, .12, .1, V.tumma, 0, 1.32, 1.22); for (const s of [-1, 1]) k.b(.14, .22, .1, V.tumma, s * .34, iloinen ? 1.36 : 1.18, 1.22);
  }); g.add(b); g.runko = b; return g;
}
