// Kuvan kokoaminen. Maailma piirretään ensin pienenä pikselikuvana (12 pikseliä yhtä palikkaa kohti) kuin SNES-pelissä:
// rajattu väripaletti, rasterointi ja vaalea yläreuna joka esineessä. Sen päälle tulee tarkkana nykyaikainen valo:
// hehku, valonsäteet, usva ja syväterävyys. Hiukkaset, hehkut ja tekstit (kerros 1) piirretään lopuksi täydellä tarkkuudella.
import * as T from '../vendor/three.min.js';
export const PX = 12, TARKKA = 1;
const LAHI = 1, KAUKO = 190, taso = new T.PlaneGeometry(2, 2), oma = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), lava = new T.Scene(), levy = new T.Mesh(taso); levy.frustumCulled = false; lava.add(levy);
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', aine = (f, un, o = {}) => new T.ShaderMaterial({vertexShader: VS, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false, ...o});
const kohina = (() => { const n = 64, d = new Uint8Array(n * n * 4); let s = 7; const r = () => (s = Math.imul(s, 48271) >>> 0) % 65521 / 65521, l = Array.from({length: 4}, () => Float32Array.from({length: n * n}, r)); for (let k = 0; k < 4; k++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let q = 0, w = 0; for (const [v, m] of [[8, 1], [16, .5], [32, .25]]) { const a = x / n * v, b = y / n * v, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, F = f * f * (3 - 2 * f), G = g * g * (3 - 2 * g), p = (I, J) => l[k][(J % v) * n + I % v + v * n % 7]; q += m * ((p(i, j) * (1 - F) + p(i + 1, j) * F) * (1 - G) + (p(i, j + 1) * (1 - F) + p(i + 1, j + 1) * F) * G); w += m; } d[(y * n + x) * 4 + k] = q / w * 255; } const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
let rt = null, rt2 = null, b1 = null, b2 = null; const pieni = new T.OrthographicCamera(), koko = new T.Vector2(1, 1), puoli = new T.Vector2(1, 1);
// tahto: usva = matalan usvan määrä, sade = valonsäteet, vari = usvan väri
export const ilma = {usva: {value: .6}, kauko: {value: .8}, sateet: {value: .3}, usvaV: {value: new T.Color('#dfe6ff')}, sadeV: {value: new T.Color('#fff2d0')}, aika: {value: 0}, minaK: {value: new T.Vector3()}, raja: {value: 54}};
const viim = aine(`uniform sampler2D k;uniform highp sampler2D z;uniform vec2 r;uniform float valotus;varying vec2 u;
  float syv(vec2 d){return texture2D(z,u+d/r).x*${(KAUKO - LAHI).toFixed(1)};}
  vec3 neutraali(vec3 c){c*=valotus;float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float n=1.-.0576/(p+.24-.76);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
  float raster(vec2 p){p=mod(p,4.);vec2 a=mod(p,2.),b=floor(p/2.);return (4.*mod(a.x*2.+a.y*3.,4.)+mod(b.x*2.+b.y*3.,4.)+.5)/16.;}
  void main(){vec3 c=texture2D(k,u).rgb;float d=syv(vec2(0.)),y=syv(vec2(0.,1.))-d,a=syv(vec2(0.,-1.))-d,o=syv(vec2(1.,0.))-d,v=syv(vec2(-1.,0.))-d;
    if(d<${(KAUKO - LAHI - 1).toFixed(1)}){if(max(max(o,v),a)>.7)c*=.62;else if(y>.7)c=c*1.22+.012;}
    c=pow(clamp(neutraali(c),0.,1.),vec3(1./2.2));float l=max(c.r,max(c.g,c.b));c=mix(c*vec3(.94,.93,1.07),c*vec3(1.03,1.,.95),smoothstep(.2,.8,l));
    c=floor(c*21.+raster(u*r)*.8+.1)/21.;gl_FragColor=vec4(c,1.);}`, {k: {value: null}, z: {value: null}, r: {value: koko}, valotus: {value: 1}});
export const valotus = viim.uniforms.valotus;
const sumea = aine('uniform sampler2D k;uniform vec2 s;varying vec2 u;void main(){vec3 c=texture2D(k,u).rgb*.2;c+=(texture2D(k,u+s*1.4).rgb+texture2D(k,u-s*1.4).rgb)*.24;c+=(texture2D(k,u+s*3.3).rgb+texture2D(k,u-s*3.3).rgb)*.12;c+=(texture2D(k,u+s*5.4).rgb+texture2D(k,u-s*5.4).rgb)*.04;gl_FragColor=vec4(c,1.);}', {k: {value: null}, s: {value: new T.Vector2()}});
const U = {k: {value: null}, b: {value: null}, z: {value: null}, n: {value: kohina}, r: {value: koko}, h: {value: puoli}, o: {value: new T.Vector2()}, tark: {value: 2}, kp: {value: new T.Vector3()}, kx: {value: new T.Vector3()}, ky: {value: new T.Vector3()}, kz: {value: new T.Vector3()}, ...ilma};
const kokoa = aine(`uniform sampler2D k,b,n;uniform highp sampler2D z;uniform vec2 r,h,o;uniform vec3 kp,kx,ky,kz,usvaV,sadeV,minaK;uniform float tark,usva,kauko,sateet,aika,raja;varying vec2 u;
  void main(){vec2 s=u*2.-1.,p=(s*h*${PX}.+o)+r*.5,i=floor(p-.5)+.5,f=clamp((p-i-.5)*tark+.5,0.,1.);vec2 q=(i+f)/r;float d=texture2D(z,(floor(p)+.5)/r).x;gl_FragDepth=d;
    vec3 c=texture2D(k,q).rgb,m=texture2D(b,p/r).rgb;c=mix(c,m,smoothstep(.62,1.05,abs(s.y))*.75);
    vec3 w=kp+kx*(s.x*h.x)+ky*(s.y*h.y)+kz*(${LAHI}.+d*${KAUKO - LAHI}.);float taivas=step(.999,d);
    vec2 e=w.xz*.015;float a=texture2D(n,e+vec2(aika*.0045,-aika*.003)).r,g=texture2D(n,e*2.3+vec2(-aika*.007,aika*.005)).g,l=length(w.xz-minaK.xz),y=w.y-minaK.y;
    float sumu=smoothstep(.36,.68,a*.65+g*.35)*exp(-max(0.,y)*.34)*smoothstep(1.5,13.,l)*usva*(1.-taivas);
    float et=max(smoothstep(15.,42.,l),smoothstep(.76,1.,pow(pow(abs(w.x),4.)+pow(abs(w.z),4.),.25)/raja))*kauko;et=mix(et*(.8+.4*a),kauko*(.62+.4*a),taivas);sumu=1.-(1.-clamp(sumu,0.,.9))*(1.-clamp(et,0.,.92));
    vec3 v=usvaV*(.8+.3*g)+m*.22;c=mix(c,v,sumu);c+=max(vec3(0.),m-.66)*.7;
    float sa=s.x*h.x*.05+s.y*h.y*.03,t=texture2D(n,vec2(sa+aika*.003,aika*.006+sa*.2)).b;c+=sadeV*smoothstep(.5,.78,t)*sateet*(.35+.65*smoothstep(-1.1,1.,s.y))*(.4+.6*(1.-l/60.));
    c*=1.-.24*smoothstep(.75,1.55,length(s*vec2(.92,1.)));gl_FragColor=vec4(c,1.);}`, U, {depthTest: true, depthWrite: true, depthFunc: T.AlwaysDepth});
const kuva = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, {depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o});
function varmista(w, h) { // kohdekuvat varataan 48 pikselin portain, jotta zoomaus ei varaa muistia joka kuvassa
  w = Math.ceil((w + 3) / 48) * 48; h = Math.ceil((h + 3) / 48) * 48; if (rt && rt.width === w && rt.height === h) return; for (const q of [rt, rt2, b1, b2]) { q?.depthTexture?.dispose(); q?.dispose(); }
  rt = kuva(w, h, {depthBuffer: true, type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType)}); rt2 = kuva(w, h); b1 = kuva(w / 2, h / 2); b2 = kuva(w / 2, h / 2); koko.set(w, h);
}
const vie = (p, m, kohde) => { levy.material = m; p.setRenderTarget(kohde); p.render(lava, oma); }, vx = new T.Vector3(), vy = new T.Vector3();
export const res = {value: koko}; // pikselikuvan koko spriteille
export function kuvaa(p, kohtaus, kamera, korkeus) {
  puoli.set(kamera.right, kamera.top); varmista(puoli.x * 2 * PX, puoli.y * 2 * PX); kamera.updateMatrixWorld(); const e = kamera.matrixWorld.elements; vx.set(e[0], e[1], e[2]); vy.set(e[4], e[5], e[6]);
  // kamera liikkuu kokonaisin pikselein ja loppu siirretään valmiissa kuvassa, joten pikselit eivät väreile
  const a = kamera.position.dot(vx) * PX, b = kamera.position.dot(vy) * PX, da = Math.round(a) - a, db = Math.round(b) - b; pieni.left = -koko.x / 2 / PX; pieni.right = -pieni.left; pieni.bottom = -koko.y / 2 / PX; pieni.top = -pieni.bottom; pieni.near = LAHI; pieni.far = KAUKO; pieni.updateProjectionMatrix(); pieni.quaternion.copy(kamera.quaternion); pieni.position.copy(kamera.position).addScaledVector(vx, da / PX).addScaledVector(vy, db / PX);
  p.setRenderTarget(rt); p.render(kohtaus, pieni); viim.uniforms.k.value = rt.texture; viim.uniforms.z.value = rt.depthTexture; vie(p, viim, rt2);
  sumea.uniforms.k.value = rt2.texture; sumea.uniforms.s.value.set(2 / koko.x, 0); vie(p, sumea, b1); sumea.uniforms.k.value = b1.texture; sumea.uniforms.s.value.set(0, 2 / koko.y); vie(p, sumea, b2); sumea.uniforms.k.value = b2.texture; sumea.uniforms.s.value.set(3.4 / koko.x, 0); vie(p, sumea, b1); sumea.uniforms.k.value = b1.texture; sumea.uniforms.s.value.set(0, 3.4 / koko.y); vie(p, sumea, b2);
  U.k.value = rt2.texture; U.b.value = b2.texture; U.z.value = rt.depthTexture; U.o.value.set(-da, -db); U.tark.value = Math.max(1, korkeus / (puoli.y * 2 * PX)); U.kp.value.copy(kamera.position); U.kx.value.copy(vx); U.ky.value.copy(vy); U.kz.value.set(-e[8], -e[9], -e[10]); vie(p, kokoa, null);
  p.autoClear = false; kamera.layers.set(TARKKA); p.render(kohtaus, kamera); kamera.layers.set(0); p.autoClear = true;
}
