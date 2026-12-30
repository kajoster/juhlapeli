// Kuutiohiukkaset (konfetti, ilotulitus, liekit) ja tähtihypyn tähdet kumpikin yhtenä piirtokutsuna sekä lumi-, lehti- ja sadesää.
import * as T from '../vendor/three.min.js';
const MAX = 1000, l = [], M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color();
export const tyhjenna = () => { l.length = 0; };
export const kuutiot = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), MAX);
kuutiot.setColorAt(0, C.set('#fff')); kuutiot.frustumCulled = false; kuutiot.count = 0; kuutiot.instanceMatrix.setUsage(T.DynamicDrawUsage);
const TAHTI = new T.InstancedMesh((() => { // litteä viisisakarainen tähti, joka katsoo aina kameraan
  const p = [], k = i => { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? .46 : 1; return [Math.cos(a) * q, Math.sin(a) * q, 0]; }; for (let i = 0; i < 10; i++) p.push(0, 0, 0, ...k(i), ...k(i + 1)); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); return g; })(), new T.MeshBasicMaterial(), 220);
TAHTI.setColorAt(0, C.set('#fff')); TAHTI.frustumCulled = false; TAHTI.count = 0; kuutiot.add(TAHTI);
let i0 = 0, pohja = () => 0; export const asetaPohja = f => { pohja = f; };
export function hiukka(x, y, z, vx, vy, vz, vari, koko, ika, o = {}) { const p = {x, y, z, vx, vy, vz, c: new T.Color(vari), s: koko, t: 0, ika, g: o.g ?? 9, k: o.k ?? 1, kasva: o.kasva || 0, tahti: o.tahti, r: Math.random() * 6}; if (l.length < MAX) l.push(p); else l[i0++ % MAX] = p; }
const R = Math.random, r = a => (R() - .5) * 2 * a, yksi = a => a[R() * a.length | 0];
const suunta = v => { const a = R() * 6.283, z = R() * 2 - 1, q = Math.sqrt(1 - z * z); return [Math.cos(a) * q * v, z * v, Math.sin(a) * q * v]; };
// tähtihyppy: iso tähti välähtää hahmon takana ja pienet tähdet lentävät ympärille
export const tahdet = (x, y, z, varit, n = 14) => {
  hiukka(x - 1.4, y + .5, z - 1.4, 0, 9, 0, varit[0], 2, .55, {g: 16, k: 0, kasva: 1, tahti: 1});
  const a0 = R() * 6.283; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, v = 5.5 + R() * 3; hiukka(x + Math.cos(a) * .8, y + r(.5), z + Math.sin(a) * .8, Math.cos(a) * v, 1.6 + R() * 2.4, Math.sin(a) * v, varit[i % varit.length], .42 + R() * .4, .8 + R() * .7, {g: 1.6, k: 2.2, tahti: 1}); }
};
export const konfetti = (x, y, z, varit, n = 40, v = 7) => { n *= .45; v *= .8; for (let i = 0; i < n; i++) hiukka(x + r(.3), y, z + r(.3), r(v * .6), v * (.7 + R() * .7), r(v * .6), yksi(varit), .12 + R() * .12, 1.4 + R() * 1.4, {g: 8, k: 1.3}); };
export const pamaus = (x, y, z, varit, n = 70) => { const a = yksi(varit), b = yksi(varit); for (let i = 0; i < n; i++) { const [p, q, s] = suunta(9 + R() * 3); hiukka(x, y, z, p, q, s, i % 3 ? a : b, .26 + R() * .16, 1.1 + R() * .8, {g: 3.2, k: 1.5}); } };
export const poks = (x, y, z, c, n = 12) => { n *= .6; for (let i = 0; i < n; i++) { const [p, q, s] = suunta(4); hiukka(x, y, z, p, q + 2, s, c, .16, .5 + R() * .3); } };
export const liekki = (x, y, z, s = 1) => hiukka(x + r(.7 * s), y, z + r(.7 * s), r(.4), 2.4 + R() * 2.4 * s, r(.4), yksi(['#ff5a1f', '#ff9a1f', '#ffd23c', '#ffe98a']), (.35 + R() * .4) * s, .5 + R() * .7, {g: -2, k: .4});
export const suihku = (x, y, z, dx, dz, c = '#8fd8ff') => hiukka(x, y, z, dx + r(.6), 5 + R() * 2, dz + r(.6), c, .16 + R() * .1, 1.4, {g: 9, k: 0});
export function paivita(dt) {
  let n = 0, m = 0; for (let i = l.length - 1; i >= 0; i--) { const p = l[i]; p.t += dt; if (p.t >= p.ika) { l[i] = l[l.length - 1]; l.pop(); } }
  for (const p of l) { const k = Math.exp(-p.k * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 5 && p.g > 0) { const m = pohja(p.x, p.z) + .08; if (p.y < m) { p.y = m; p.vy = 0; } }
    const u = p.t / p.ika; let s = p.s * (1 + p.kasva * u) * (u > .6 ? (1 - u) / .4 : 1); if (p.tahti) { if (m < 220) { if (u < .12) s *= u / .12; M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(-.6155, Math.PI / 4, p.k ? p.r + p.t * 2.5 : 0, 'YXZ')), S.setScalar(Math.max(.001, s))); TAHTI.setMatrixAt(m, M); TAHTI.setColorAt(m++, p.c); } continue; } M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.r + p.t * 3, p.r * 2 + p.t * 2, 0, 'XYZ')), S.setScalar(Math.max(.001, s))); kuutiot.setMatrixAt(n, M); kuutiot.setColorAt(n++, p.c); }
  TAHTI.count = m; TAHTI.instanceMatrix.needsUpdate = TAHTI.instanceColor.needsUpdate = true; kuutiot.count = n; kuutiot.instanceMatrix.needsUpdate = kuutiot.instanceColor.needsUpdate = true;
}
// Sää kulkee kameran mukana ja kiertää ympäri näytönohjaimessa.
const SAAT = {lumi: [260, ['#ffffff', '#e6f2ff'], 1.1, .3, 1.1], kirsikka: [120, ['#ffc4dc', '#ff9cc4', '#fff0f6'], .8, .3, 2.2], lehdet: [80, ['#e8862a', '#c94f2a', '#f0b93a'], 1, .34, 2.4], terälehdet: [90, ['#ff9a1f', '#ffc23a', '#ff6a2a'], .8, .3, 2], konfetti: [90, ['#ffd21f', '#8fc0ff', '#a8e0a0', '#f0a8ea', '#ffffff'], .8, .24, 2], hohto: [90, ['#ffe98a', '#fff6d0', '#e8ffb8'], -.18, .34, 1.8]};
export function saa(laji) {
  const [n, varit, v, koko, heilu] = SAAT[laji] || SAAT.hohto, g = new T.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p.set([R() * 44, R() * 22, R() * 44], i * 3); C.set(yksi(varit)); c.set([C.r, C.g, C.b], i * 3); }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('c0', new T.BufferAttribute(c, 3));
  const m = new T.Points(g, new T.ShaderMaterial({uniforms: {t: {value: 0}, kes: {value: new T.Vector3()}, h: {value: 900}, v: {value: v}, koko: {value: koko}, heilu: {value: heilu}},
    vertexShader: 'attribute vec3 c0;varying vec3 c;uniform float t,h,v,koko,heilu;uniform vec3 kes;void main(){c=c0;vec3 p=position;p.y-=t*v*(.7+fract(position.x)*.6);p.x+=sin(t*.9+position.z)*heilu;p.z+=cos(t*.7+position.x)*heilu;vec3 o=kes-vec3(22.,0.,22.);p.xz=mod(p.xz-o.xz,44.)+o.xz;p.y=mod(p.y,22.)-2.+kes.y;vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=koko*h;}',
    fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(c,smoothstep(1.,.25,d)*.8);\n#include <colorspace_fragment>\n}', transparent: true, depthWrite: false})); m.frustumCulled = false; m.layers.set(1); m.renderOrder = 7; return m;
}
// lumi lentää, kun sen läpi kahlaa tai siihen osuu tähtihyppy
export const pollahdys = (x, y, z, c, n = 14, v = 5) => { n = Math.ceil(n * .6); v *= .75; for (let i = 0; i < n; i++) { const a = R() * 6.283, q = v * (.3 + R() * .7); hiukka(x + r(.4), y, z + r(.4), Math.sin(a) * q, 2 + R() * v, Math.cos(a) * q, c, .14 + R() * .2, .6 + R() * .6, {g: 13, k: 1}); } };
