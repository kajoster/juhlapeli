// 3D-spritet: palikkahahmo kuvataan valmiiksi kahdeksasta suunnasta ja kaikissa asennoissa yhdeksi kuva-arkiksi, jolle piirretään
// tumma ääriviiva. Pelissä koko joukko on sen jälkeen pelkkiä kuvia, joten iso tanssijoukko piirtyy yhdellä käskyllä.
import * as T from '../vendor/three.min.js';
import {hahmo, liikuta} from './palikat.js';
import {U, valoisuus} from './valot.js';
export const YAW = Math.PI / 4, PITCH = 35.264 * Math.PI / 180, CP = Math.cos(PITCH), SP = Math.sin(PITCH);
const SAR = 12, RIV = 11, KOKO = 2048, FW = 170, FH = 186, LEV = 5.2, KORK = LEV * FH / FW, JALKA = .95;
// asennot: 0–1 seisoo, 2–7 juoksee, 8 ilmassa, 9–14 tanssii, 15 pieraisee
export const ASENTOJA = 16;
const asento = i => i < 2 ? {v: 0, t: i * 1.3} : i < 8 ? {v: 1, t: (i - 2) * .0952} : i === 8 ? {v: 0, ilmassa: true, t: 0} : i < 15 ? {v: 0, tanssi: 1, t: (i - 9) * .1247} : {v: 0, pieru: 1, t: 0};
let S = null; const arkit = new Map();
function valmistele() {
  const nay = new T.Scene(), k = new T.OrthographicCamera(-LEV / 2, LEV / 2, KORK - JALKA, -JALKA, .1, 60); k.position.set(Math.sin(YAW) * CP * 25, SP * 25, Math.cos(YAW) * CP * 25); k.lookAt(0, 0, 0);
  const a = new T.DirectionalLight('#fff6e8', 2.5); a.position.set(-1, 6, 5); const b = new T.DirectionalLight('#bcd4ff', 1); b.position.set(6, 1, -4); nay.add(a, b, new T.HemisphereLight('#ffffff', '#8a86a8', 1.7));
  const pieni = new T.WebGLRenderTarget(FW * 2, FH * 2, {type: T.HalfFloatType, samples: 0}), v = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: {k: {value: pieni.texture}, p: {value: new T.Vector2(1 / FW, 1 / FH)}},
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D k;uniform vec2 p;varying vec2 u;vec4 o(vec2 d){return texture2D(k,clamp(u+d*p,.004,.996));}void main(){vec4 c=.25*(o(vec2(.25))+o(vec2(-.25))+o(vec2(.25,-.25))+o(vec2(-.25,.25)));float r=0.;for(int i=0;i<12;i++){float q=float(i)*.5236;r=max(r,o(vec2(cos(q),sin(q))*1.9).a);}
      vec3 v=pow(clamp(c.rgb/max(c.a,.01),0.,1.),vec3(1./2.2));v=mix(vec3(dot(v,vec3(.3,.6,.1))),v,1.12);v=clamp((v-.5)*1.08+.52,0.,1.);float a=max(c.a,r*.95);gl_FragColor=vec4(mix(vec3(.085,.09,.19),v,c.a/max(a,.01)),a);}`}));
  const t = new T.Scene(); t.add(v); S = {nay, k, pieni, t, tk: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)};
}
// Kuvaa hahmon arkille. avain = hahmon nimi + hattu
// jako = 1 oma hahmo tarkkana, 2 muut puolikkaalla tarkkuudella (neljäsosa muistista)
export function arkki(piirturi, avain, asu, hattu, jako = 1) {
  avain += '|' + jako; if (arkit.has(avain)) return arkit.get(avain); if (!S) valmistele();
  const h = hahmo(asu, hattu, false), rt = new T.WebGLRenderTarget(KOKO / jako, KOKO / jako, {depthBuffer: false}), fw = FW / jako, fh = FH / jako, p = {pimeys: U.pimeys.value, n: U.vN.value, tm: piirturi.toneMapping, va: piirturi.shadowMap.enabled, ac: piirturi.autoClear, pr: piirturi.getPixelRatio(), c: piirturi.getClearAlpha()};
  h.traverse(m => { m.castShadow = m.receiveShadow = false; }); S.nay.add(h); U.pimeys.value = 0; U.vN.value = 0; piirturi.toneMapping = T.NoToneMapping; piirturi.autoClear = true; piirturi.setClearAlpha(0); piirturi.setPixelRatio(1);
  for (let d = 0; d < 8; d++) for (let i = 0; i < ASENTOJA; i++) {
    h.rotation.y = d * Math.PI / 4; const a = asento(i); if (a.tanssi) a.tanssi = 1; liikuta(h, a); const f = d * ASENTOJA + i;
    piirturi.setRenderTarget(S.pieni); piirturi.render(S.nay, S.k); rt.viewport.set(f % SAR * fw, (f / SAR | 0) * fh, fw, fh); rt.scissor.copy(rt.viewport); rt.scissorTest = true; piirturi.setRenderTarget(rt); piirturi.render(S.t, S.tk);
  }
  piirturi.setRenderTarget(null); S.nay.remove(h); U.pimeys.value = p.pimeys; U.vN.value = p.n; piirturi.toneMapping = p.tm; piirturi.autoClear = p.ac; piirturi.setClearAlpha(p.c); piirturi.setPixelRatio(p.pr);
  const o = {rt, avain, fw, fh, korkeus: h.palloY}; arkit.set(avain, o); return o;
}
// yksi kuva kaupan hyllylle: hahmo hattu päässä tai reppu selässä
export function kuvake(piirturi, asu, hattu, takaa) {
  if (!S) valmistele(); const a = {fw: FW, fh: FH, rt: new T.WebGLRenderTarget(FW, FH, {depthBuffer: false})}, h = hahmo(asu, hattu, false), tm = piirturi.toneMapping, va = [U.pimeys.value, U.vN.value], ca = piirturi.getClearAlpha();
  S.nay.add(h); U.pimeys.value = U.vN.value = 0; piirturi.toneMapping = T.NoToneMapping; piirturi.setClearAlpha(0); h.rotation.y = takaa ? 3.6 : Math.PI / 4; liikuta(h, asento(0)); piirturi.setRenderTarget(S.pieni); piirturi.render(S.nay, S.k); piirturi.setRenderTarget(a.rt); piirturi.render(S.t, S.tk); piirturi.setRenderTarget(null);
  S.nay.remove(h); [U.pimeys.value, U.vN.value] = va; piirturi.toneMapping = tm; piirturi.setClearAlpha(ca); const c = kankaalle(piirturi, a, 0, 0); a.rt.dispose(); return c;
}
export function vapautaMuut(pidä) { for (const [k, a] of arkit) if (!pidä.has(k)) { a.rt.dispose(); arkit.delete(k); } }
export function muotokuva(piirturi, a) { // puhekuplan kasvokuva
  return kankaalle(piirturi, a, ASENTOJA % SAR * a.fw, (ASENTOJA / SAR | 0) * a.fh);
}
function kankaalle(piirturi, a, x, y0) {
  const FW = a.fw, FH = a.fh, d = new Uint8Array(FW * FH * 4); piirturi.readRenderTargetPixels(a.rt, x, y0, FW, FH, d); const c = document.createElement('canvas'); c.width = FW; c.height = FH; const g = c.getContext('2d'), im = g.createImageData(FW, FH);
  for (let y = 0; y < FH; y++) im.data.set(d.subarray((FH - 1 - y) * FW * 4, (FH - y) * FW * 4), y * FW * 4); g.putImageData(im, 0, 0); return c;
}
const MAX = 40, W = [1, 1, 1];
export const savy = {value: new T.Color('#fff')}, varjoSuunta = {value: new T.Vector2(.6, -.4)};
export class Joukko { // kaikki samaa arkkia käyttävät hahmot
  constructor(a, koht) {
    const g = new T.InstancedBufferGeometry(), at = (n, k) => { const b = new T.InstancedBufferAttribute(new Float32Array(MAX * k), k); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return b; };
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.p = at('iP', 4); this.c = at('iC', 4); this.f = at('iF', 2); this.g = g; this.n = 0;
    const u = {k: {value: a.rt.texture}, savy, vs: varjoSuunta}, pohja = `attribute vec4 iP,iC;attribute vec2 iF;varying vec2 u;varying vec4 c;uniform vec2 vs;const vec2 F=vec2(${(FW / KOKO).toFixed(8)},${(FH / KOKO).toFixed(8)});void main(){c=iC;u=(iF+position.xy*.98+.01)*F;float sx=(position.x-.5)*${LEV.toFixed(4)}*iP.w,sy=(position.y*${KORK.toFixed(4)}-${JALKA})*iP.w;`;
    const kuva = (vs, fs, o) => { const m = new T.Mesh(g, new T.ShaderMaterial({uniforms: u, vertexShader: pohja + vs, fragmentShader: 'uniform sampler2D k;uniform vec3 savy;varying vec2 u;varying vec4 c;void main(){vec4 q=texture2D(k,u);' + fs, transparent: true, ...o})); m.frustumCulled = false; koht.add(m); return m; }, oik = 'vec3(.70710678,0.,-.70710678)';
    // pysty kuva: syvyys lasketaan pystyssä seisovan hahmon mukaan, jotta talojen taakse voi mennä
    const pysty = `vec3 p=iP.xyz+${oik}*sx+vec3(0.,sy/${CP.toFixed(5)},0.)+vec3(.5,.41,.5)*1.3;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
    this.osat = [kuva(`vec2 lv=normalize(vec2(-vs.y,vs.x));if(lv.x<lv.y)lv=-lv;vec3 p=vec3(iP.x,c.a+.06,iP.z)+vec3(lv.x,0.,lv.y)*sx*.9+vec3(vs.x,0.,vs.y)*max(0.,sy)*1.05;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, 'if(q.a<.1)discard;gl_FragColor=vec4(.03,.03,.12,.33*q.a);}', {depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4}),
      kuva(pysty, 'if(q.a<.35)discard;gl_FragColor=vec4(pow(q.rgb,vec3(2.2))*c.rgb*savy,q.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', {}),
      kuva(pysty, 'if(q.a<.5)discard;gl_FragColor=vec4(.75,.82,1.,.42);}', {depthFunc: T.GreaterDepth, depthWrite: false})];
    this.osat[0].renderOrder = 1; this.osat[2].renderOrder = 2; this.osat[1].renderOrder = 3; this.koht = koht;
  }
  tyhja() { this.n = 0; }
  // suunta maailmassa (0 = +z), as = asento, maa = maan korkeus varjoa varten
  lisaa(x, y, z, suunta, as, koko = 1, maa = 0, kirkkaus = 1) { if (this.n >= MAX) return; const i = this.n++, d = (Math.round(suunta / (Math.PI / 4)) % 8 + 8) % 8, f = d * ASENTOJA + as; valoisuus(x, z, W); this.p.setXYZW(i, x, y, z, koko); this.c.setXYZW(i, W[0] * kirkkaus, W[1] * kirkkaus, W[2] * kirkkaus, maa); this.f.setXY(i, f % SAR, f / SAR | 0); }
  valmis() { this.g.instanceCount = this.n; for (const a of [this.p, this.c, this.f]) a.needsUpdate = true; for (const o of this.osat) o.visible = this.n > 0; }
  pois() { for (const o of this.osat) { this.koht.remove(o); o.material.dispose(); } this.g.dispose(); }
}
// kello ja tila -> asennon numero
export const asentoNyt = s => s.pieru > .25 ? 15 : s.ilmassa ? 8 : s.v > .12 ? 2 + (s.t / .0952 | 0) % 6 : s.tanssi ? 9 + (s.t / .1247 | 0) % 6 : (s.t / 1.3 | 0) % 2;
