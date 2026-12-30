// Muokkautuva maa. Kenttä on korkeuskartta (neljä ruutua palikkaa kohti): lumeen ja hiekkaan painuneet jäljet pysyvät koko juhlan ajan,
// vesi aaltoilee ja vilja kaatuu. Maalikartta on sen päällä värillinen kerros (värijauhe, tomaatti, valopolut).
import * as T from '../vendor/three.min.js';
import {aine, arpa, pinta, siemen} from './palikat.js';
import {U, valaise, VALOT_GLSL} from './valot.js';
// koot: L = kentän leveys, N = ruutuja, M = maalikartan ruutuja, P = saaren puolikas, R = kuinka kauas saa kävellä, k = pohjakuvan pikseleitä palikkaa kohti
export const KOOT = {pieni: {L: 40, N: 160, M: 192, P: 19, R: 17.3, k: 16}, vesi: {L: 80, N: 160, M: 320, P: 37, R: 34, k: 8}, iso: {L: 112, N: 448, M: 448, P: 54, R: 50, k: 8}};
// loivat kummut juhlapaikan ympärillä: sama kaava näytönohjaimessa ja täällä
export const kumpu = (x, z) => { const r = Math.min(1, Math.max(0, (Math.hypot(x, z) - 26) / 14)); return r ? r * r * (3 - 2 * r) * Math.max(0, Math.sin(x * .13 + 1) * Math.cos(z * .11) + Math.sin((x + z) * .07 + 2) * .8 + 1.2) * 1.15 : 0; };
const KUMPU = 'float kumpu(vec2 w){return smoothstep(26.,40.,length(w))*max(0.,sin(w.x*.13+1.)*cos(w.y*.11)+sin((w.x+w.y)*.07+2.)*.8+1.2)*1.15*kumpuja;}\n';
const mod = (a, n) => (a % n + n) % n, rajaa = (v, a, b) => v < a ? a : v > b ? b : v;
export const sisalla = (x, z, r) => (x / r) ** 4 + (z / r) ** 4 < 1; // saaren muoto: pyöristetty neliö
export const maalari = (w, f) => { const c = document.createElement('canvas'); c.width = c.height = w; f(c.getContext('2d'), w); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.NearestFilter; t.anisotropy = 4; t.flipY = false; return t; };
export const aikaU = {value: 0};
export class Maasto {
  constructor(laji, pohja, varit, mitat = KOOT.pieni) {
    const {L, N, M} = this.k = mitat, mk = Math.round(L / 40);
    this.laji = laji; this.h = new Float32Array(N * N); this.b = new Float32Array(N * N); this.v = laji === 'vesi' || laji === 'tahdet' ? new Float32Array(N * N) : null; this.d = new Uint8Array(N * N); this.vaihe = 0; this.siirto = 0; this.muuttui = this.maaliMuuttui = true;
    this.korko = {lumi: 1.25, hiekka: .55, vesi: 1, tahdet: 1}[laji] || 0; const r = arpa(77), k = Array.from({length: 7}, () => [r() * 6, ((r() * 4 | 0) + 1) * mk, ((r() * 4 | 0) + 1) * mk]);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N * 6.2832, w = j / N * 6.2832; let q = 0; k.forEach(([a, b, c], n) => { q += Math.sin(u * b + w * c * (n % 2 ? 1 : -1) + a); }); this.b[j * N + i] = laji === 'lumi' ? .52 + q * .035 + r() * .012 : laji === 'hiekka' ? .5 + Math.sin(u * 22 * mk + Math.sin(w * 3 * mk) * 1.6) * .07 + q * .02 : .5; }
    this.h.set(this.v ? this.b.map(() => 0) : this.b); this.kork = new T.DataTexture(this.d, N, N, T.RedFormat); this.m = new Uint8Array(M * M * 4); this.maali = new T.DataTexture(this.m, M, M, T.RGBAFormat);
    for (const t of [this.kork, this.maali]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.unpackAlignment = 1; }
    this.u = {kentta: {value: this.kork}, maaliK: {value: this.maali}, siirto: {value: 0}, korko: {value: this.korko}, aika: aikaU, hehkuva: {value: 0}, syva: {value: new T.Color(varit?.[0] || '#1f7fc8')}, matala: {value: new T.Color(varit?.[1] || '#59c8ee')}, kumpuja: {value: mitat === KOOT.iso ? 1 : 0}}; this.pohja = pohja; this.g = this.tee();
  }
  tee() {
    const {L, N, P: PUOLI} = this.k, iso = this.k === KOOT.iso, askel = iso ? this.korko ? 2 : 4 : this.korko ? 1 : 8, n = N / askel, s = L / n, p = [], id = Array.from({length: 25}, () => []), nro = new Int32Array((n + 1) ** 2).fill(-1), uv = [], nor = [], piste = (i, j) => { const q = j * (n + 1) + i; if (nro[q] < 0) { nro[q] = p.length / 3; const x = rajaa(i * s - L / 2, -PUOLI, PUOLI), z = rajaa(j * s - L / 2, -PUOLI, PUOLI); p.push(x, 0, z); nor.push(0, 1, 0); uv.push(x / L + .5, z / L + .5); } return nro[q]; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (sisalla((i + .5) * s - L / 2, (j + .5) * s - L / 2, PUOLI)) { const a = piste(i, j), b = piste(i + 1, j), c = piste(i + 1, j + 1), d = piste(i, j + 1); id[(j * 5 / n | 0) * 5 + (i * 5 / n | 0)].push(a, d, c, a, c, b); }
    const at = [['position', p, 3], ['normal', nor, 3], ['uv', uv, 2]].map(([k, a, m]) => [k, new T.BufferAttribute(new Float32Array(a), m)]);
    const l = this.laji, vesi = l === 'vesi' || l === 'tahdet', m = valaise(new T.MeshPhongMaterial({map: this.pohja, shininess: vesi ? 90 : l === 'lumi' ? 22 : 4, specular: vesi ? '#9ab8d8' : l === 'lumi' ? '#38405a' : '#0c0c0c'}), s => {
      Object.assign(s.uniforms, this.u); const y = `uniform sampler2D kentta,maaliK;uniform float siirto,korko,aika,hehkuva,kumpuja;uniform vec3 syva,matala;${KUMPU}vec2 ku(vec2 w){return vec2(w.x/${L}.+.5,(w.y+siirto)/${L}.+.5);}\n`;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + y).replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed.y+=kumpu(position.xz);${this.korko ? `transformed.y+=(texture2D(kentta,ku(position.xz)).r${vesi ? '-.5' : ''})*korko;` : ''}`);
      const e = (1 / N).toFixed(6);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + y + 'float arv(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}\n').replace('#include <map_fragment>', `
        vec2 K=ku(vMaailma.xz);vec4 mal=texture2D(maaliK,K);float kh=texture2D(kentta,K).r;
        vec3 poh=texture2D(map,vec2(vMapUv.x,fract(vMapUv.y+siirto/${L}.))).rgb;
        ${this.korko ? `vec2 dh=vec2(texture2D(kentta,K+vec2(${e},0.)).r-texture2D(kentta,K-vec2(${e},0.)).r,texture2D(kentta,K+vec2(0.,${e})).r-texture2D(kentta,K-vec2(0.,${e})).r)*korko*${(N / L / 2).toFixed(2)};` : 'vec2 dh=vec2(0.);'}
        ${iso ? 'float ku0=kumpu(vMaailma.xz);dh+=vec2(kumpu(vMaailma.xz+vec2(.4,0.))-ku0,kumpu(vMaailma.xz+vec2(0.,.4))-ku0)*2.5;' : ''}
        ${l === 'lumi' ? 'float lu=smoothstep(.04,.2,kh+(arv(floor(vMaailma.xz*8.))-.5)*.06);vec3 lum=mix(vec3(.3,.4,.74),vec3(.82,.87,.97),smoothstep(.08,.5,kh));vec2 kp=floor(vMaailma.xz*9.);lum+=step(.985,arv(kp+floor(siirto*9.)))*(.5+.5*sin(aika*3.+arv(kp+3.)*40.))*.7;poh=mix(poh*.8,lum,lu);' : ''}
        ${l === 'hiekka' ? 'poh*=.72+kh*.56;' : ''}
        ${l === 'vesi' ? 'vec2 vp=floor(vec2(vMaailma.x,vMaailma.z+siirto)*8.)/8.;float lv=vp.x+vp.y,pv=vp.x-vp.y,ka=sin(lv*.9+aika*.7+sin(pv*.55+aika*.3)*1.3)*.5+sin(lv*1.7-aika*.5+sin(pv*.9-lv*.35)*1.7)*.35;poh=mix(syva,matala,.42+ka*.2+(kh-.5)*1.6);float kv_=sin(lv*2.3+aika*1.3+sin(pv*.8+aika*.4)*2.+sin(pv*2.1)*.6);poh+=smoothstep(.9,1.,kv_*.8+sin(pv*1.3+lv*.4+aika*.6)*.32)*matala*.55;poh+=smoothstep(.62,.8,kh+abs(dh.x+dh.y)*.12)*vec3(.55,.62,.66);' : ''}
        ${l === 'tahdet' ? 'vec2 gp=vMaailma.xz*.07;float ga=atan(gp.y,gp.x),gr=length(gp);float sp=sin(ga*2.+gr*9.-aika*.35)*.5+.5;poh=mix(vec3(.02,.02,.1),mix(vec3(.24,.06,.42),vec3(.05,.28,.52),sin(gr*7.+aika*.2)*.5+.5),sp*.85)+vec3(.8,.6,.9)*exp(-gr*5.5);vec2 tk=floor(vMaailma.xz*5.);float ta=arv(tk);poh+=step(.965,ta)*(.5+.5*sin(aika*2.+ta*900.))*vec3(1.,.95,.8);poh+=abs(kh-.5)*vec3(.8,1.2,2.);' : ''}
        poh=mix(poh,mal.rgb,mal.a${l === 'lumi' ? '*.85' : ''});diffuseColor.rgb*=poh;`)
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=mal.rgb*mal.a*hehkuva;${l === 'tahdet' ? 'totalEmissiveRadiance+=poh*.75;' : ''}`);
      if (this.korko || iso) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(normalize(vec3(-dh.x*${vesi ? '1.8' : '1.25'},1.,-dh.y*${vesi ? '1.8' : '1.25'})),0.)).xyz);`);
    }, 'maa' + l + L); const e = new T.Group(); // viisi kertaa viisi palaa, joista piirretään vain näkyvät
    for (const q of id) if (q.length) { const g = new T.BufferGeometry(); for (const [k, a] of at) g.setAttribute(k, a); g.setIndex(new T.BufferAttribute(new Uint32Array(q), 1)); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const i of q) { x0 = Math.min(x0, p[i * 3]); x1 = Math.max(x1, p[i * 3]); z0 = Math.min(z0, p[i * 3 + 2]); z1 = Math.max(z1, p[i * 3 + 2]); } g.boundingSphere = new T.Sphere(new T.Vector3((x0 + x1) / 2, 1, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0) / 2 + 5); const o = new T.Mesh(g, m); o.receiveShadow = true; e.add(o); }
    this.aine = m; return e;
  }
  i(x, z) { const {L, N, M} = this.k; return mod(Math.floor((z + this.siirto + L / 2) / L * N), N) * N + mod(Math.floor((x + L / 2) / L * N), N); }
  // maan pinnan korkeus maailmassa
  y(x, z) { return (this.k === KOOT.iso ? kumpu(x, z) : 0) + (this.korko && !this.v ? this.h[this.i(x, z)] * this.korko : 0); }
  ruudut(x, z, r, f) { const {L, N, M} = this.k; const k = N / L, c = (x + L / 2) * k, d = (z + this.siirto + L / 2) * k, R = Math.ceil(r * k); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const a = Math.floor(c) + i, b = Math.floor(d) + j, q = Math.hypot(a + .5 - c, b + .5 - d) / k; if (q <= r) f(mod(b, N) * N + mod(a, N), q); } this.muuttui = true; }
  // painaa kuopan (syvyys 0–1 = pohjan korkeus) ja kasaa koskemattomaan reunaan vallin. Jälki jää: valli ei täytä vanhoja jälkiä.
  paina(x, z, r, pohja = .06, valli = .1) { if (this.v) return this.tippa(x, z, r, -.25); if (!this.korko) return; const h = this.h, b = this.b; this.ruudut(x, z, r * 1.6, (i, q) => { if (q < r) { const t = q / r, u = pohja + t * t * t * .16; if (h[i] > u) h[i] += (u - h[i]) * .7; } else if (h[i] > b[i] - .04) h[i] = Math.min(b[i] + .2, .98, h[i] + valli * (1 - Math.abs(q / r - 1.25) / .35) * .35); }); }
  kasaa(x, z, r, k) { if (!this.korko || this.v) return; this.ruudut(x, z, r, (i, q) => { this.h[i] = Math.min(1, this.h[i] + k * (1 - (q / r) ** 2)); }); }
  kohti(x, z, r, arvo, k = 1) { this.ruudut(x, z, r, i => { this.h[i] += (arvo - this.h[i]) * k; }); }
  tippa(x, z, r, v) { if (this.v) this.ruudut(x, z, r, (i, q) => { this.v[i] += v * (1 - q / r); }); }
  varita(x, z, r, vari, voima = 1, rosoa = .35) { const {L, M} = this.k; // maaliläiskä
    c.set(vari); const k = M / L, cx = (x + L / 2) * k, cz = (z + this.siirto + L / 2) * k, R = Math.ceil(r * (1 + rosoa) * k), m = this.m, a0 = Math.random() * 6, rr = Math.round(c.r ** (1 / 2.2) * 255), gg = Math.round(c.g ** (1 / 2.2) * 255), bb = Math.round(c.b ** (1 / 2.2) * 255); this.maaliMuuttui = true;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j) / k, a = Math.atan2(j, i), e = r * (1 + rosoa * (Math.sin(a * 5 + a0) * .5 + Math.sin(a * 9 + a0 * 3) * .5)); if (d > e) continue; const q = (mod(Math.floor(cz) + j, M) * M + mod(Math.floor(cx) + i, M)) * 4, w = Math.min(1, (e - d) * 3) * voima, u = m[q + 3] ? w : 1; m[q] += (LIN[rr] - m[q]) * u; m[q + 1] += (LIN[gg] - m[q + 1]) * u; m[q + 2] += (LIN[bb] - m[q + 2]) * u; m[q + 3] = Math.max(m[q + 3], w * 255); }
  }
  pyyhi(x, z, r) { const {L, M} = this.k; const k = M / L, cx = (x + L / 2) * k, cz = (z + this.siirto + L / 2) * k, R = Math.ceil(r * k); this.maaliMuuttui = true; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j < R * R) { const q = (mod(Math.floor(cz) + j, M) * M + mod(Math.floor(cx) + i, M)) * 4 + 3; this.m[q] *= .4; } }
  puhdas() { this.m.fill(0); this.maaliMuuttui = true; }
  vieri(d) { const {L, N, M} = this.k; // matto liikkuu: uusi reuna palautuu ennalleen
    const k = N / L, a = Math.floor(this.siirto * k); this.siirto += d; const b = Math.floor(this.siirto * k); for (let j = Math.min(a, b); j < Math.max(a, b); j++) { const r = mod(d < 0 ? j : j, N); for (let i = 0; i < N; i++) this.h[r * N + i] = this.b[r * N + i] + Math.random() * .05; } const p = Math.floor(this.siirto * M / L), o = Math.floor((this.siirto - d) * M / L); for (let j = Math.min(o, p); j < Math.max(o, p); j++) this.m.fill(0, mod(j, M) * M * 4, (mod(j, M) + 1) * M * 4); this.muuttui = this.maaliMuuttui = true;
  }
  askel() {
    this.u.siirto.value = this.siirto; if (this.v) this.aallot();
    if (this.muuttui) { const d = this.d, h = this.h, o = this.v ? .5 : 0; for (let i = 0; i < d.length; i++) { const q = (h[i] + o) * 255; d[i] = q < 0 ? 0 : q > 255 ? 255 : q; } this.kork.needsUpdate = true; this.muuttui = false; }
    if (this.maaliMuuttui) { this.maali.needsUpdate = true; this.maaliMuuttui = false; }
  }
  aallot() { const {N} = this.k, h = this.h, v = this.v; for (let j = 0; j < N; j++) { const r = j * N, u = (j ? j - 1 : N - 1) * N, d = (j < N - 1 ? j + 1 : 0) * N; for (let i = 0; i < N; i++) { const a = h[r + i]; v[r + i] = (v[r + i] + ((h[u + i] + h[d + i] + h[r + (i ? i - 1 : N - 1)] + h[r + (i < N - 1 ? i + 1 : 0)]) * .25 - a) * .42) * .976; } } for (let i = 0; i < h.length; i++) h[i] = rajaa((h[i] + v[i]) * .996, -.45, .45); this.muuttui = true; }
  pois() { this.kork.dispose(); this.maali.dispose(); this.pohja.dispose(); for (const o of this.g.children) o.geometry.dispose(); this.aine.dispose(); }
}
const c = new T.Color(), LIN = Uint8Array.from({length: 256}, (_, i) => Math.round((i / 255) ** 2.2 * 255));

// Kasvusto: tuhansia korsia tai kukkia yhtenä piirtona. Kentän korkeus kertoo, onko kasvi pystyssä (vilja, kukkaketo).
export function kasvusto(maasto, sarja, paikat, kaatuu = true, koko = 1) {
  const g = new T.Group(), Mx = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3();
  for (const m of sarja.tee().children) { if (m.isPoints) continue; const mat = valaise(m.material.clone(), sh => { sh.uniforms.kentta = maasto.u.kentta; sh.uniforms.aika = aikaU; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D kentta;uniform float aika;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvec3 ip=instanceMatrix[3].xyz;float kk=texture2D(kentta,ip.xz/${maasto.k.L}.+.5).r;float ko=${kaatuu ? 'smoothstep(.12,.4,kk)*.86+.14' : 'smoothstep(.55,.95,kk)'};transformed*=${kaatuu ? 'vec3(1.,ko,1.)' : 'ko'};float tu=sin(aika*1.7+ip.x*.55+ip.z*.4)*.12+sin(aika*3.1+ip.x)*.04;transformed.xz+=position.y*position.y*tu*ko*.35;`); }, 'kasvi' + kaatuu + maasto.k.L);
    const im = new T.InstancedMesh(m.geometry, mat, paikat.length); paikat.forEach(([x, z, r = 0, k = 1, y = 0], i) => im.setMatrixAt(i, Mx.compose(p.set(x, y, z), q.setFromEuler(e.set(0, r, 0)), s.setScalar(k * koko)))); im.frustumCulled = false; im.receiveShadow = true; im.castShadow = false; g.add(im); } return g;
}

// Irtolehdet ja terälehdet: makaavat maassa, kunnes joku juoksee läpi tai puhaltaa. Lasketaan vain liikkuvat.
export class Lehdet {
  constructor(n, varit, koko = .42, paksu = .05, r0 = 0, r1 = 17) {
    this.n = n; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.k = new Float32Array(n); this.el = new Uint8Array(n).fill(1); this.o = new T.InstancedMesh(new T.BoxGeometry(koko, paksu, koko * .72), valaise(new T.MeshBasicMaterial({color: '#fff'}), null, 'lehti'), n); this.o.frustumCulled = false; this.r1 = r1;
    const v = new T.Color(); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = r0 + Math.sqrt(Math.random()) * (r1 - r0); this.p.set([Math.sin(a) * r, .1 + Math.random() * .12, Math.cos(a) * r], i * 3); this.k[i] = Math.random() * 6; v.set(varit[i % varit.length]).multiplyScalar(.78 + Math.random() * .22); this.o.setColorAt(i, v); }
    this.liikkujat = [];
  }
  tuuppaa(x, z, r, v, ylos = 1) { this.liikkujat.push([x, z, r, v, ylos]); }
  pyorre(x, z, dt, v = 1) { const {p, v: w, el} = this; for (let i = 0; i < this.n; i++) { const a = i * 3, dx = x - p[a], dz = z - p[a + 2], d = Math.hypot(dx, dz) || 1; if (d > 9) continue; el[i] = 1; w[a] += (dx / d * 6 - dz / d * 16) * dt * v; w[a + 2] += (dz / d * 6 + dx / d * 16) * dt * v; w[a + 1] += (12 + Math.random() * 14) * dt * v; } }
  askel(dt) {
    const {p, v, k, el} = this, L2 = this.liikkujat; if (L2.length) for (let i = 0; i < this.n; i++) { const a = i * 3; for (const [x, z, r, f, y] of L2) { const dx = p[a] - x, dz = p[a + 2] - z, d2 = dx * dx + dz * dz; if (d2 < r * r && p[a + 1] < 3) { const d = Math.sqrt(d2) || .1, q = f * (1 - d / r) * (.5 + Math.random()); v[a] += dx / d * q; v[a + 2] += dz / d * q; v[a + 1] += q * y * .8; el[i] = 1; } } } this.liikkujat = [];
    let m = false; const j = Math.exp(-2.2 * dt); for (let i = 0; i < this.n; i++) if (el[i]) { const a = i * 3; m = true; v[a] *= j; v[a + 2] *= j; v[a + 1] = v[a + 1] * j - 5.5 * dt; p[a] += (v[a] + Math.sin(k[i] + p[a + 1] * 2) * .5 * Math.min(1, p[a + 1])) * dt; p[a + 1] += v[a + 1] * dt; p[a + 2] += v[a + 2] * dt; const d = Math.hypot(p[a], p[a + 2]); if (d > this.r1) { p[a] *= this.r1 / d; p[a + 2] *= this.r1 / d; }
      const maa = .08 + (k[i] % 1) * .16; if (p[a + 1] < maa) { p[a + 1] = maa; v[a + 1] = 0; if (Math.abs(v[a]) + Math.abs(v[a + 2]) < .25) el[i] = 0; } const h = p[a + 1] - maa; E.set(h > .02 ? k[i] + p[a + 1] * 3 : (k[i] % .5) - .25, k[i] * 3 + p[a], h > .02 ? k[i] * 2 + p[a + 1] * 2 : 0); this.o.setMatrixAt(i, X.compose(P.set(p[a], p[a + 1], p[a + 2]), Q.setFromEuler(E), S)); }
    if (m) this.o.instanceMatrix.needsUpdate = true;
  }
}
const X = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1);

// Tausta: taivas saaren takana ja pilvimeri sen alla, tai avovesi ympärillä.
export function tausta() {
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({depthWrite: false, uniforms: {yla: {value: new T.Color()}, ala: {value: new T.Color()}, pilvi: {value: new T.Color()}, tahti: {value: 0}, revontuli: {value: 0}, aika: aikaU, k: {value: new T.Vector3(1, 0, 0)}, kiekko: {value: new T.Vector4(0, 0, 0, 0)}, kv: {value: new T.Color()}},
    vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,.99999,1.);}',
    fragmentShader: `uniform vec3 yla,ala,pilvi,k,kv;uniform float tahti,revontuli,aika;uniform vec4 kiekko;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=vec2(u.x*k.x,u.y);vec3 c=mix(ala,yla,smoothstep(-.75,.8,u.y));vec2 q=floor((p+k.yz*.012)*95.);float s=h(q);c+=step(.993,s)*tahti*(.45+.55*sin(aika*2.+s*4000.));
      if(kiekko.w>0.){float d=length(p-kiekko.xy);c=mix(c,kv,smoothstep(kiekko.w,kiekko.w-.008,d));c+=kv*.35*exp(-max(0.,d-kiekko.w)*7.);}
      if(revontuli>0.){for(int i=0;i<3;i++){float f=float(i),y=.25+f*.2+sin(p.x*(1.6+f*.5)+aika*(.25+f*.1)+f*2.)*.16+sin(p.x*4.+aika*.5)*.04,d=u.y-y;float a=smoothstep(-.02,.03,d)*exp(-max(0.,d)*3.2)*(.55+.45*sin(p.x*26.+aika*1.4+f*3.+sin(p.x*9.)*2.));c+=mix(vec3(.1,1.,.5),mix(vec3(.2,.7,1.),vec3(.9,.2,.9),f*.5),clamp(d*2.6,0.,1.))*a*revontuli*.75;}}
      vec2 w=p*vec2(1.5,2.6)+k.yz*vec2(.045,.09)+vec2(aika*.018,0.);float e=n(w*2.)*.6+n(w*4.3+3.)*.3+n(w*9.)*.1;e=floor(e*14.)/14.;c=mix(c,pilvi,smoothstep(.42,.62,e)*smoothstep(.35,-.55,u.y)*.85);
      gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`})); m.frustumCulled = false; m.renderOrder = -5; return m;
}
export function meri(syva, matala, P = 19) { // rauhallinen vesi saaren ympärillä, valot heijastuvat siihen
  const g = new T.PlaneGeometry(260, 260); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, new T.ShaderMaterial({uniforms: {...U, aika: aikaU, a: {value: new T.Color(syva)}, b: {value: new T.Color(matala)}}, depthWrite: false,
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: VALOT_GLSL + `uniform vec3 a,b;uniform float aika;varying vec3 w;void main(){vec2 p=floor(w.xz*5.)/5.;float s=sin(p.x*.9+aika*.8+sin(p.y*.7+aika*.5)*1.6)*sin(p.y*1.1-aika*.6+sin(p.x*.5)*2.);float d=(p.x-p.y)*.7,e=sin((p.x+p.y)*2.6+aika*2.+sin(d*1.4)*1.7);vec3 c=mix(a,b,.4+s*.28)+smoothstep(.9,1.,e*.6+s*.5)*b*.6;vec3 l=valot(w)-vec3(1.-pimeys);c=c*(1.-pimeys)+l*(.13+.5*smoothstep(.1,.9,e))*.6;
    float r=pow(abs(w.x/${(P + .6).toFixed(1)}),4.)+pow(abs(w.z/${(P + .6).toFixed(1)}),4.);c+=smoothstep(1.5,1.,r+sin(aika*1.6)*.12)*vec3(.22,.28,.3)*(1.-pimeys);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`})); m.position.y = -1.3; m.renderOrder = -1; m.frustumCulled = false; m.renderOrder = -4; return m;
}
// Saaren reuna: palikkapylväitä, joista näkyvät vain kameran puoleiset kyljet
export function reunat(maa, v, paksu, PUOLI = 19) { const syvyys = 1, n = Math.ceil(PUOLI / 1.25) + 1;
  const r = arpa(5), l = [], q = 1.25; for (let x = -n; x <= n; x++) for (let z = -n; z <= n; z++) { const X = x * q, Z = z * q; if (!sisalla(X, Z, PUOLI + .5) || (sisalla(X + q * 1.2, Z, PUOLI + .3) && sisalla(X, Z + q * 1.2, PUOLI + .3))) continue; l.push([X, Z, (2.6 + r() * 5) * syvyys]); }
  const g = new T.Group(), M4 = new T.Matrix4(), tee = (t, c, ko, y) => { const m = new T.InstancedMesh(new T.BoxGeometry(q, 1, q), valaise(new T.MeshPhongMaterial({map: pinta(t), color: c, shininess: 4}), null, 'reuna'), l.length); l.forEach(([x, z, h], i) => { const H = ko || h; m.setMatrixAt(i, M4.makeScale(1, H, 1).setPosition(x, y - H / 2, z)); }); m.frustumCulled = false; m.receiveShadow = true; g.add(m); }; tee('kivi', v[3], 0, -.05 - paksu * .2); tee(maa, v[1], .8 + paksu, paksu - .02); return g;
}
// Maan pikselikuva: 16 pikseliä palikkaa kohti
export function pohjakuva(nimi, v, piirra, {L, k: K} = KOOT.pieni) {
  const W = L * K, r = arpa(siemen(nimi)), src = pinta(nimi).image, kivi = pinta('kivi').image; return maalari(W, g => {
    g.fillStyle = g.createPattern(src, 'repeat'); g.fillRect(0, 0, W, W); g.globalCompositeOperation = 'multiply'; g.fillStyle = v[0]; g.fillRect(0, 0, W, W); g.globalCompositeOperation = 'source-over'; for (let i = 0; i < W; i++) { g.fillStyle = i % 2 ? '#ffffff12' : '#00000010'; const s = 8 + r() * 30 | 0; g.fillRect(r() * W | 0, r() * W | 0, s, s * .7 | 0); }
    const P = (x, z, w, d, c) => { g.fillStyle = c; g.fillRect(Math.round((x - w / 2 + L / 2) * K), Math.round((z - d / 2 + L / 2) * K), Math.round(w * K), Math.round(d * K)); };
    const kiveys = (sisa) => { const k = document.createElement('canvas'); k.width = k.height = W; const q = k.getContext('2d'); q.fillStyle = '#000'; for (let x = 0; x < L; x += .5) for (let z = 0; z < L; z += .5) if (sisa(x - L / 2 + .25, z - L / 2 + .25, r())) q.fillRect(x * K, z * K, K / 2, K / 2); q.globalCompositeOperation = 'source-in'; q.fillStyle = q.createPattern(kivi, 'repeat'); q.fillRect(0, 0, W, W); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = .55; q.fillStyle = '#b4b0b4'; q.fillRect(0, 0, W, W); q.globalAlpha = 1; q.globalCompositeOperation = 'multiply'; q.fillStyle = v[2]; const o = document.createElement('canvas'); o.width = o.height = W; const u = o.getContext('2d'); u.drawImage(k, 0, 0); u.globalCompositeOperation = 'source-in'; u.fillStyle = v[2]; u.fillRect(0, 0, W, W); q.drawImage(o, 0, 0); g.drawImage(k, 0, 0); }; piirra(P, kiveys, g);
  });
}
export {aine};
