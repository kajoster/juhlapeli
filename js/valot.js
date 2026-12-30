// Värivalot: lamput, tulet ja ilotulitteiden välähdykset. Näytönohjain laskee niistä enintään 12 kirkkainta,
// joten valoja saa olla näyttämöllä vaikka satoja. pimeys = 0 tavallinen valo, 1 = näkyy vain se, minne valo osuu.
import * as T from '../vendor/three.min.js';
const N = 12, lista = [], salamat = [], vari = new T.Color();
export const U = {vP: {value: Array.from({length: N}, () => new T.Vector4(0, 0, 1, 0))}, vC: {value: Array.from({length: N}, () => new T.Vector3())}, vN: {value: 0}, pimeys: {value: 0}};
export const valoja = {max: N};
export const VALOT_GLSL = `uniform vec4 vP[${N}];uniform vec3 vC[${N}];uniform int vN;uniform float pimeys;
vec3 valot(vec3 w){vec3 s=vec3(1.-pimeys);for(int i=0;i<${N};i++){if(i>=vN)break;vec2 d=w.xz-vP[i].xy;float q=max(0.,1.-dot(d,d)*vP[i].z);s+=vC[i]*(q*q*vP[i].w);}return s;}\n`;
export function valo(x, z, r, c, i = 1) { lista.push([x, z, r, c, i * .75]); }
export function salama(x, z, c, i = 1.6, r = 17, ika = .8) { if (salamat.length < 14) salamat.push({x, z, c, i, r, ika, t: 0}); }
export function paivitaValot(dt) {
  for (let i = salamat.length - 1; i >= 0; i--) { const s = salamat[i]; s.t += dt; if (s.t > s.ika) salamat.splice(i, 1); else lista.push([s.x, s.z, s.r, s.c, s.i * (1 - s.t / s.ika) ** 2]); }
  if (lista.length > valoja.max) { lista.sort((a, b) => b[4] * b[2] - a[4] * a[2]); lista.length = valoja.max; }
  lista.forEach(([x, z, r, c, i], k) => { vari.set(c); U.vP.value[k].set(x, z, 1 / (r * r), i); U.vC.value[k].set(vari.r, vari.g, vari.b); }); U.vN.value = lista.length; lista.length = 0;
}
// sama lasku prosessorilla hahmoja varten
export function valoisuus(x, z, ulos) { const s = 1 - U.pimeys.value; let r = s, g = s, b = s; for (let k = 0; k < U.vN.value; k++) { const p = U.vP.value[k], c = U.vC.value[k], dx = x - p.x, dz = z - p.y, q = Math.max(0, 1 - (dx * dx + dz * dz) * p.z), v = q * q * p.w; r += c.x * v; g += c.y * v; b += c.z * v; } ulos[0] = Math.min(2.2, r); ulos[1] = Math.min(2.2, g); ulos[2] = Math.min(2.2, b); return ulos; }
// lisää valot three.js:n valmiiseen materiaaliin. lisa(shader) saa muokata lisää.
export function valaise(m, lisa, avain = '') {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMaailma;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wP=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwP=instanceMatrix*wP;\n#endif\nvMaailma=(modelMatrix*wP).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMaailma;\n' + VALOT_GLSL).replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb*=valot(vMaailma);');
    lisa?.(s);
  }; m.customProgramCacheKey = () => 'valot' + avain; return m;
}
