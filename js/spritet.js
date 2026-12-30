// 3D-spritet: palikkahahmo kuvataan valmiiksi kahdeksasta suunnasta ja kaikissa asennoissa yhdeksi kuva-arkiksi, jolle piirretään
// tumma ääriviiva. Pelissä koko joukko on sen jälkeen pelkkiä kuvia, joten iso tanssijoukko piirtyy yhdellä käskyllä.
import * as T from '../vendor/three.min.js';
import {hahmo, liikuta} from './palikat.js';
import {U, valoisuus} from './valot.js';
import {PX, res} from './kuvaus.js';
export const YAW = Math.PI / 4, PITCH = 35.264 * Math.PI / 180, CP = Math.cos(PITCH), SP = Math.sin(PITCH);
const SAR = 12, RIV = 11, FW = 64, FH = 70, TIH = 4, LEV = FW / PX, KORK = FH / PX, JALKA = 11 / PX; // yksi arkin pikseli = yksi maailman pikseli
// asennot: 0–1 seisoo, 2–7 juoksee, 8 ilmassa, 9–14 tanssii, 15 tähtihyppy
export const ASENTOJA = 16;
const asento = i => i < 2 ? {v: 0, t: i * 1.3} : i < 8 ? {v: 1, t: (i - 2) * .0952} : i === 8 ? {v: 0, ilmassa: true, t: 0} : i < 15 ? {v: 0, tanssi: 1, t: (i - 9) * .1247} : {v: 0, tahtihyppy: 1, t: 0};
let S = null; const arkit = new Map();
function valmistele() {
  const nay = new T.Scene(), k = new T.OrthographicCamera(-LEV / 2, LEV / 2, KORK - JALKA, -JALKA, .1, 60); k.position.set(Math.sin(YAW) * CP * 25, SP * 25, Math.cos(YAW) * CP * 25); k.lookAt(0, 0, 0);
  const a = new T.DirectionalLight('#fff6e8', 2.5); a.position.set(-1, 6, 5); const b = new T.DirectionalLight('#bcd4ff', 1); b.position.set(6, 1, -4); nay.add(a, b, new T.HemisphereLight('#ffffff', '#8a86a8', 1.7));
  const pieni = new T.WebGLRenderTarget(FW * TIH, FH * TIH, {type: T.HalfFloatType, samples: 0, minFilter: T.NearestFilter, magFilter: T.NearestFilter}), v = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: {k: {value: pieni.texture}},
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    // 16 näytettä yhdeksi pikseliksi: neljä valon sävyä joka väristä, varjot sinertävät ja yhden pikselin tumma ääriviiva
    fragmentShader: `uniform sampler2D k;varying vec2 u;const vec2 F=vec2(${FW}.,${FH}.);float peitto(vec2 p){if(p.x<0.||p.y<0.||p.x>=F.x||p.y>=F.y)return 0.;float a=0.;for(int i=0;i<4;i++)a+=texture2D(k,(p+vec2(mod(float(i),2.),floor(float(i)/2.))*.5+.25)/F).a;return a*.25;}
      void main(){vec2 p=floor(u*F);vec4 c=vec4(0.);float t=0.;for(int i=0;i<16;i++){vec4 q=texture2D(k,(p+vec2(mod(float(i),4.),floor(float(i)/4.))*.25+.125)/F);c+=q;t+=q.a*step(max(q.r,max(q.g,q.b)),.05);}
      if(c.a<7.5){float r=max(max(peitto(p+vec2(1.,0.)),peitto(p-vec2(1.,0.))),max(peitto(p+vec2(0.,1.)),peitto(p-vec2(0.,1.))));gl_FragColor=r>.49?vec4(.11,.09,.2,1.):vec4(0.);return;}
      vec3 v=pow(clamp(c.rgb/c.a,0.,1.),vec3(1./2.2));if(t>6.)v=vec3(.09,.08,.17);else{float l=max(v.r,max(v.g,v.b)),q=(floor(l*6.+.35)+.35)/6.;v*=clamp(q,.12,1.)/max(l,.01);v=mix(vec3(dot(v,vec3(.3,.6,.1))),v,1.14);v*=mix(vec3(.86,.84,1.1),vec3(1.04,1.01,.95),smoothstep(.35,.85,q));}gl_FragColor=vec4(clamp(v,0.,1.),1.);}`}));
  const t = new T.Scene(); t.add(v); S = {nay, k, pieni, t, tk: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)};
}
// Kuvaa hahmon arkille. avain = hahmon nimi + hattu
export function arkki(piirturi, avain, asu, hattu) {
  if (arkit.has(avain)) return arkit.get(avain); if (!S) valmistele();
  const h = hahmo(asu, hattu, false), rt = new T.WebGLRenderTarget(FW * SAR, FH * RIV, {depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter}), fw = FW, fh = FH, p = {pimeys: U.pimeys.value, n: U.vN.value, tm: piirturi.toneMapping, va: piirturi.shadowMap.enabled, ac: piirturi.autoClear, pr: piirturi.getPixelRatio(), c: piirturi.getClearAlpha()};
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
    const u = {k: {value: a.rt.texture}, savy, vs: varjoSuunta, res}, pohja = `attribute vec4 iP,iC;attribute vec2 iF;varying vec2 u;varying vec4 c;uniform vec2 vs,res;const vec2 F=vec2(${(1 / SAR).toFixed(8)},${(1 / RIV).toFixed(8)});void main(){c=iC;u=(iF+position.xy)*F;float sx=(position.x-.5)*${LEV.toFixed(4)}*iP.w,sy=(position.y*${KORK.toFixed(4)}-${JALKA})*iP.w;`;
    const kuva = (vs, fs, o) => { const m = new T.Mesh(g, new T.ShaderMaterial({uniforms: u, vertexShader: pohja + vs, fragmentShader: 'uniform sampler2D k;uniform vec3 savy;varying vec2 u;varying vec4 c;void main(){vec4 q=texture2D(k,u);' + fs, transparent: true, ...o})); m.frustumCulled = false; koht.add(m); return m; }, oik = 'vec3(.70710678,0.,-.70710678)';
    // pysty kuva: syvyys lasketaan pystyssä seisovan hahmon mukaan, jotta talojen taakse voi mennä
    const pysty = `vec3 p=iP.xyz+${oik}*sx+vec3(0.,sy/${CP.toFixed(5)},0.)+vec3(.5,.40825,.5)*1.3;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);vec4 a=projectionMatrix*viewMatrix*vec4(iP.xyz,1.);vec2 e=(a.xy*.5+.5)*res;gl_Position.xy+=(floor(e+.5)-e)/res*2.;}`;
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
export const asentoNyt = s => s.tahtihyppy > .25 ? 15 : s.ilmassa ? 8 : s.v > .12 ? 2 + (s.t / .0952 | 0) % 6 : s.tanssi ? 9 + (s.t / .1247 | 0) % 6 : (s.t / 1.3 | 0) % 2;
