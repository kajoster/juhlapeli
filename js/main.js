// Juhlapeli: pelin kulku, ohjaus, kamera, moninpeli ja valikot.
import * as T from '../vendor/three.min.js';
import {JUHLAT, VUODENAJAT, KUUT, juhla, vuosi, lahin, lahinAika, tanaan, ymd, dn, paivina, koska} from './juhlat.js';
import {Sarja, ASUT, hahmo, liikuta, mokottaja, kopioi, purku, hehkuKorkeus, hehkuVoima, pinta} from './palikat.js';
import {rakenna, hattu, SADE, AUKIO, KESKUS, KEHA} from './teemat.js';
import * as H from './hiukkaset.js';
import {net, host, join, leave, broadcast, toHost, toPlayer, toHostFast, toPlayerFast, silence, cleanCode, katkaise, PELAAJIA} from './verkko.js';
import {unlock, sleep, sound, fart, sfx, setTune} from './aanet.js';
const SIVU = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : 'https://kajoster.github.io/juhlapeli/';
const $ = id => document.getElementById(id), nyt = () => performance.now(), rajaa = (v, a, b) => Math.max(a, Math.min(b, v)), pyor = v => Math.round(v * 100) / 100, R = Math.random;
const kulma = d => Math.atan2(Math.sin(d), Math.cos(d)), rauha = matchMedia('(prefers-reduced-motion: reduce)').matches, kosketus = matchMedia('(pointer: coarse)').matches;

// --- Tallennus: vain tämän selaimen muistiin ---
const muisti = {nimi: 'Juhlija', asu: 0, aani: true, musiikki: true, leimat: {}, viety: 0};
try { Object.assign(muisti, JSON.parse(localStorage.getItem('juhlapeli') || '{}')); } catch { /* ei muistia */ }
const talleta = () => { try { localStorage.setItem('juhlapeli', JSON.stringify(muisti)); } catch { /* ei muistia */ } };
sound.on = muisti.aani; sound.music = muisti.musiikki;
const profiili = () => ({n: muisti.nimi, c: muisti.asu}), siisti = p => ({n: String(p?.n || 'Juhlija').slice(0, 12), c: ASUT[p?.c] ? p.c : 0});

// --- Näyttämö ---
const kangas = $('kuva'), piirturi = new T.WebGLRenderer({canvas: kangas, antialias: !kosketus || devicePixelRatio < 2, powerPreference: 'high-performance'});
piirturi.shadowMap.enabled = true; piirturi.shadowMap.type = T.PCFShadowMap; piirturi.toneMapping = T.NeutralToneMapping; piirturi.toneMappingExposure = 1.05;
const kohtaus = new T.Scene(), kamera = new T.PerspectiveCamera(58, 1, .3, 260), aurinko = new T.DirectionalLight('#fff', 2), taivasvalo = new T.HemisphereLight('#fff', '#888', 1.5), keskivalo = new T.PointLight('#ffc070', 0, 40, 1.6);
aurinko.castShadow = true; aurinko.shadow.mapSize.setScalar(kosketus ? 1024 : 2048); Object.assign(aurinko.shadow.camera, {left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 130}); aurinko.shadow.bias = -.0006; aurinko.shadow.normalBias = .05;
kohtaus.fog = new T.Fog('#fff', 50, 150); keskivalo.position.set(0, 7, 9); kohtaus.add(aurinko, aurinko.target, taivasvalo, keskivalo, H.kuutiot);
let laatu = 0, omaLaatu = false; const LAADUT = [2, 1.5, 1.15, 1, .8];
function koko() { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, LAADUT[laatu]); piirturi.setPixelRatio(pr); piirturi.setSize(w, h, false); kamera.aspect = w / h; kamera.fov = w < h ? 68 : 56; kamera.updateProjectionMatrix(); hehkuKorkeus.value = h * pr / (2 * Math.tan(kamera.fov * Math.PI / 360)); if (paikka?.saa) paikka.saa.material.uniforms.h.value = hehkuKorkeus.value; }
addEventListener('resize', koko);

let paikka = null; // nykyinen juhlapaikka
const taivas = new T.Mesh(new T.SphereGeometry(200, 24, 12), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: {yla: {value: new T.Color()}, ala: {value: new T.Color()}, tahti: {value: 0}},
  vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 yla,ala;uniform float tahti;varying vec3 p;float h(vec3 q){return fract(sin(dot(q,vec3(12.98,78.23,37.7)))*43758.5);}void main(){vec3 d=normalize(p);vec3 c=mix(ala,yla,smoothstep(-.02,.62,d.y));vec3 q=floor(d*90.);float s=step(.9965,h(q))*step(.06,d.y);c+=s*tahti*(.5+.5*h(q+1.));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'})); taivas.renderOrder = -2; taivas.frustumCulled = false; kohtaus.add(taivas);
const ruutu = (w, d, t, c, s) => { const m = pinta(t).clone(); m.repeat.set(w / 2 / s, d / 2 / s); m.needsUpdate = true; const g = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshPhongMaterial({map: m, color: c, shininess: 4, specular: '#111111'})); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; return g; };

function vaihda(id, y) {
  if (paikka) { kohtaus.remove(paikka.g); purku(paikka.g); }
  const p = rakenna(id, y), g = new T.Group(), v = p.maa.v, t = p.tai; paikka = {...p, g, id, y, vj: juhla(id)};
  g.add(p.kiintea); for (const l of p.liikkuvat) g.add(l.g);
  g.add(ruutu(150, 150, p.maa.t, v[0], 2));
  // aukio ja neljä polkua mukulakivistä, reunoilta rosoisesti
  const k = new Sarja(), a = (x, z) => { const s = Math.sin(x * 12.9 + z * 78.2) * 43758.5; return s - Math.floor(s); };
  for (let x = -SADE; x <= SADE; x++) for (let z = -SADE; z <= SADE; z++) { const r = Math.hypot(x, z), e = a(x, z); if (r > SADE - 1) continue; if (r < AUKIO + e * 1.6 || Math.min(Math.abs(x), Math.abs(z)) < 1.6 + (e > .7 ? 1 : 0)) k.b(1, .08 + (e * 3 | 0) * .012, 1, ['#ffffff', '#f0ece4', '#e2dfda'][e * 3 | 0], x, 0, z, {t: 'kivi', r: 0}); }
  const kivet = k.tee(false); kivet.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.set(v[2]); m.receiveShadow = true; m.geometry.attributes.uv.array.forEach((q, i, u) => { const n = m.geometry.attributes.position.array, j = i >> 1; u[i] = (i & 1 ? n[j * 3 + 2] : n[j * 3]) / 4; }); } }); g.add(kivet);
  // reunan palikkavuoret: kylki ja pinta erikseen
  const M = new T.Matrix4(), n = p.rinne.length, kylki = new T.InstancedMesh(new T.BoxGeometry(3, 1, 3), new T.MeshPhongMaterial({map: pinta('kivi'), color: v[3], shininess: 4}), n), paa = new T.InstancedMesh(new T.BoxGeometry(3.04, .9, 3.04), new T.MeshPhongMaterial({map: pinta(p.maa.t), color: v[1], shininess: 4}), n);
  p.rinne.forEach(([x, h, z], i) => { kylki.setMatrixAt(i, M.makeScale(1, Math.max(.1, h - .9), 1).setPosition(x, Math.max(.1, h - .9) / 2, z)); paa.setMatrixAt(i, M.identity().setPosition(x, h - .45, z)); }); for (const m of [kylki, paa]) { m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
  // taivas, valot, pilvet ja aurinko tai kuu
  taivas.material.uniforms.yla.value.set(t.yla); taivas.material.uniforms.ala.value.set(t.ala); taivas.material.uniforms.tahti.value = t.tahti; kohtaus.fog.color.set(t.ala); aurinko.color.set(t.au); aurinko.intensity = t.av; taivasvalo.color.set(t.tv[0]); taivasvalo.groundColor.set(t.tv[1]); taivasvalo.intensity = t.tv[2]; keskivalo.intensity = t.valo; hehkuVoima.value = t.hehku; paikka.suunta = new T.Vector3(...t.suunta).normalize();
  const s = new Sarja(); s.vox(4.4, 4.4, 1, 2.6, 0, 0, 0, () => t.kiekko, {t: 'valo'}); s.valo(0, 0, 0, t.kiekko, 60); const kiekko = s.tee(false); kiekko.position.copy(paikka.suunta).multiplyScalar(175); kiekko.lookAt(0, 0, 0); g.add(kiekko); kiekko.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.fog = false; m.material.toneMapped = false; } });
  const pi = []; for (let i = 0; i < 16; i++) { const q = i * 2.4, r = 70 + a(i, 1) * 60; for (let j = 0; j < 4; j++) pi.push([Math.sin(q) * r + (j - 1.5) * 7, 36 + a(i, 2) * 16, Math.cos(q) * r + a(i, j) * 6, 9 + a(j, i) * 7, 3 + a(i + j, 3) * 3]); }
  const pilvet = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({color: t.pilvi, fog: false, transparent: true, opacity: .9}), pi.length); pi.forEach(([x, y, z, w, h], i) => pilvet.setMatrixAt(i, M.makeScale(w, h, w * .7).setPosition(x, y, z))); pilvet.frustumCulled = false; g.add(pilvet); paikka.pilvet = pilvet;
  // hohtava kehä: tähän tavarat tuodaan
  const kr = new T.Mesh(new T.RingGeometry(KEHA - .35, KEHA, 48), new T.MeshBasicMaterial({color: p.q.varit[0], transparent: true, opacity: .8, depthWrite: false})); kr.rotation.x = -Math.PI / 2; kr.position.y = .15; g.add(kr); paikka.keha = kr;
  paikka.saa = H.saa(p.q.saa); if (paikka.saa) g.add(paikka.saa);
  // juhlavieraat tanssivat aukiolla
  paikka.vieraat = Array.from({length: kosketus ? 6 : 8}, (_, i, n = kosketus ? 6 : 8) => { const q = (i + .5) / n * Math.PI * 2, h = hahmo((i * 3 + 1) % 4, hattu(id), false); h.position.set(Math.sin(q) * 11, .1, Math.cos(q) * 11); h.rotation.y = q + (i % 2 ? 0 : Math.PI); h.scale.setScalar(.92 + (i * 7 % 5) * .05); g.add(h); return {h, i, laji: i % 3 + 1}; });
  kohtaus.add(g); for (const q of [...pelaajat.values(), mina]) pue(q); for (const q of tavarat.values()) poistaMalli(q); tavarat.clear();
  setTune(paikka.vj.aika, false); koko(); piirraAlku();
}

// --- Pelaajat ---
const pelaajat = new Map(); // muut pelaajat: tunnus -> tila
const mina = {id: 0, x: 0, y: 0, z: 17, vx: 0, vy: 0, vz: 0, r: 0, v: 0, ilma: false, tanssi: 0, lataus: 4, pn: 0, pieru: 0, lasti: 0, p: profiili()};
function pue(q) { if (q.h) kohtaus.remove(q.h); q.p ||= profiili(); q.h = hahmo(q.p.c, paikka && hattu(paikka.id)); q.kantaa = []; if (q !== mina) { q.lappu ||= nimilappu(q.p.n); q.lappu.position.y = q.h.palloY + .75; q.h.add(q.lappu); } kohtaus.add(q.h); }
function nimilappu(n) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 64; g.font = '40px Lilita,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = '#1c2140'; g.strokeText(n, 128, 34, 240); g.fillStyle = '#fff'; g.fillText(n, 128, 34, 240); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({map: t, depthTest: false, transparent: true})); s.scale.set(4, 1, 1); s.renderOrder = 5; return s; }
const esine = () => { const g = new T.Group(), m = kopioi('e' + paikka.id, k => paikka.q.esine(k)); g.add(m); return g; };
function reppu(q, n) { if (!q.h) return; while (q.kantaa.length > n) q.h.runko.remove(q.kantaa.pop()); while (q.kantaa.length < n) { const e = esine(), i = q.kantaa.length; e.position.set((i % 2 - .5) * .16, .95 + i * .85, -1.12); e.scale.setScalar(.95); q.h.runko.add(e); q.kantaa.push(e); } }
function poista(id) { const q = pelaajat.get(id); if (!q) return; kohtaus.remove(q.h); pelaajat.delete(id); }
function lisaaPelaaja(id, p) { let q = pelaajat.get(id); if (!q) { q = {id, x: 0, y: 0, z: 17, r: 0, v: 0, lataus: 4, pn: undefined, pieru: 0, buf: []}; pelaajat.set(id, q); } q.p = siisti(p); q.lappu = null; pue(q); return q; }

// --- Maailman tila. Isäntä (tai yksinpelaaja) laskee sen ja muut saavat sen aina kokonaisena, joten kadonnut viesti tai katkos ei jätä mitään sekaisin. ---
let W = null, tahraa = false, edel = null, seurId = 1; // edel = edellinen nähty tila, josta tehosteet päätellään
const isanta = () => net.mode !== 'guest', oma = () => net.mode === 'guest' ? net.id : 0;
const tavoite = r => 8 + r * 4 + pelaajat.size * 4;
const uusiMaailma = (f, y) => ({f, y, r: 1, ph: 'peli', m: 0, g: tavoite(1), tl: 0, it: [], ca: {}, sc: {}});
const tavarat = new Map(), pyydetyt = new Map(); let mokot = [], mokoMallit = new Map();
let pylvas; // valopylväs näyttää kaukaa, missä tavara on
function tavaraMalli(i, x, z, h) { const g = esine(); g.scale.setScalar(1.5); pylvas ||= {g: new T.CylinderGeometry(.34, .34, 1, 8, 1, true), m: new T.MeshBasicMaterial({color: '#fff2b0', transparent: true, opacity: .09, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide})}; const s = new T.Mesh(pylvas.g, pylvas.m), k = h + 4; s.scale.y = k; s.position.set(x, k / 2, z); g.position.set(x, h, z); kohtaus.add(g, s); return {i, x, z, h, g, s}; }
function poistaMalli(q) { kohtaus.remove(q.g, q.s); }
function peilaa() { // tila -> näkyvät mallit ja tehosteet
  const on = new Set(); for (const [i, x, z, h] of W.it) { if (pyydetyt.has(i)) continue; on.add(i); if (!tavarat.has(i)) tavarat.set(i, tavaraMalli(i, x, z, h)); }
  for (const [i, q] of tavarat) if (!on.has(i)) { poistaMalli(q); tavarat.delete(i); }
  const me = oma(); for (const q of [mina, ...pelaajat.values()]) { const id = q === mina ? me : q.id, n = W.ca[id] || 0, s = W.sc[id] || 0, vn = edel?.ca[id] || 0, vs = edel?.sc[id] || 0; q.lasti = n; reppu(q, q === mina ? n + pyydetyt.size : n);
    if (edel && edel.f === W.f) { if (s > vs) { H.konfetti(q.x, 3.4, q.z, paikka.q.varit, 26); H.konfetti(0, 9, 0, paikka.q.varit, 40, 9); if (q === mina) { sfx.win(); muisti.viety += s - vs; talleta(); } else sfx.coin(); } else if (n < vn && W.ph === 'peli') { if (q === mina) { ilmoita('Mököttäjä nappasi yhden!', 1500); sfx.laugh(); } } else if (n > vn && q !== mina) H.poks(q.x, 2, q.z, '#ffe98a'); } }
  if (edel && edel.ph !== W.ph) W.ph === 'juhla' ? loppujuhla() : uusiKierros(); else if (edel && W.m < edel.m && W.ph === 'peli') { ilmoita('Mököttäjä vei juhlatavaran!', 1700); sfx.laugh(); }
  edel = {f: W.f, m: W.m, ph: W.ph, ca: {...W.ca}, sc: {...W.sc}}; hud();
}
function loppujuhla() { setTune(paikka.vj.aika, true); sfx.win(); fart(1, .8, 'any'); ilmoita(`${paikka.vj.nimi.toUpperCase()}!\nJuhlat alkoivat!`, 3200); if (!muisti.leimat[W.f]) { muisti.leimat[W.f] = 1; talleta(); setTimeout(() => ilmoita('Sait leiman kalenteriin!', 2200), 3600); } }
function uusiKierros() { setTune(paikka.vj.aika, false); ilmoita(`Kierros ${W.r}\nVielä isommat juhlat!`, 2200); sfx.flag(); }
const KOKO_JUHLA = 14;

function vapaaPaikka() { for (let n = 0; n < 60; n++) { const a = R() * 6.283, r = 15.5 + R() * 17, x = Math.sin(a) * r, z = Math.cos(a) * r; if (paikka.esteet.every(([u, v, s]) => Math.hypot(u - x, v - z) > s + 1.7) && W.it.every(q => Math.hypot(q[1] - x, q[2] - z) > 4)) return [pyor(x), pyor(z)]; } return [0, 20]; }
const kohta = id => id === 0 ? mina : pelaajat.get(id), kaikki = () => [0, ...pelaajat.keys()];
function ota(id, i) { const n = W.it.findIndex(q => q[0] === i); if (n < 0 || (W.ca[id] || 0) >= 3 || W.ph !== 'peli') return false; const p = kohta(id), [, x, z] = W.it[n]; if (!p || Math.hypot(p.x - x, p.z - z) > 7) return false; W.it.splice(n, 1); W.ca[id] = (W.ca[id] || 0) + 1; tahraa = true; return true; }
function puhallus(x, z) { for (const m of mokot) { const dx = m.x - x, dz = m.z - z, d = Math.hypot(dx, dz); if (d > 7.5) continue; const v = 24 - d; m.vx = dx / (d || 1) * v; m.vz = dz / (d || 1) * v; m.pyorryksissa = 3.6; if (m.saalis) { m.saalis = false; W.it.push([seurId++, pyor(rajaa(m.x, -30, 30)), pyor(rajaa(m.z, -30, 30)), .5]); tahraa = true; } } }
function isannoi(dt) {
  if (W.ph === 'juhla') { W.tl -= dt; if (W.tl <= 0) { W.ph = 'peli'; W.r++; W.m = 0; W.g = tavoite(W.r); W.it = []; mokot = []; tahraa = true; } return; }
  const n = kaikki(), maara = Math.min(26, 7 + n.length * 3); while (W.it.length < maara) { const [x, z] = vapaaPaikka(); W.it.push([seurId++, x, z, R() < .3 ? 4.6 : .5]); tahraa = true; }
  for (const id of n) { const p = kohta(id), c = W.ca[id] || 0; if (c && Math.hypot(p.x, p.z) < KEHA) { W.ca[id] = 0; W.sc[id] = (W.sc[id] || 0) + c; W.m += c; tahraa = true; if (W.m >= W.g) { W.m = W.g; W.ph = 'juhla'; W.tl = KOKO_JUHLA; W.ca = {}; W.it = []; mokot = []; return; } } }
  const M = Math.min(7, W.r + (n.length >> 1)); while (mokot.length < M) { const a = R() * 6.28; mokot.push({id: seurId++, x: Math.sin(a) * 34, z: Math.cos(a) * 34, y: 0, r: 0, vx: 0, vz: 0, pyorryksissa: 0, saalis: false, lepo: 4 + R() * 5}); }
  for (const m of mokot) {
    m.lepo -= dt; let tx = 0, tz = 0, v = 0; if (m.pyorryksissa > 0) { m.pyorryksissa -= dt; const k = Math.exp(-2.2 * dt); m.vx *= k; m.vz *= k; m.x += m.vx * dt; m.z += m.vz * dt; m.y = Math.max(0, m.pyorryksissa - 2.4) * 3.4; m.r += dt * 9; } else {
      m.y = 0; if (m.saalis) { const d = Math.hypot(m.x, m.z) || 1; tx = m.x / d * 60; tz = m.z / d * 60; v = 5; if (d > 34.5) { m.saalis = false; m.lepo = 5; } }
      else if (m.lepo <= 0) { let b = null, bd = 16; for (const id of n) if (W.ca[id]) { const p = kohta(id), d = Math.hypot(p.x - m.x, p.z - m.z); if (d < bd) { bd = d; b = id; } }
        v = 4.3 + Math.min(2, W.r * .2); if (b !== null) { const p = kohta(b); tx = p.x; tz = p.z; if (bd < 1.9 && p.y < 2.2) { W.ca[b]--; m.saalis = true; tahraa = true; } } else if (Math.hypot(m.x, m.z) < KEHA - .6) { m.lepo = 6; if (W.m > 0) { W.m--; m.saalis = true; tahraa = true; } } }
      else { tx = Math.sin(m.id * 7 + nyt() / 4000) * 26; tz = Math.cos(m.id * 5 + nyt() / 5000) * 26; v = 2; }
      const d = Math.hypot(tx - m.x, tz - m.z); if (v && d > .3) { m.x += (tx - m.x) / d * v * dt; m.z += (tz - m.z) / d * v * dt; m.r += kulma(Math.atan2(tx - m.x, tz - m.z) - m.r) * Math.min(1, dt * 7); }
    }
    tormaa(m, .9); const d = Math.hypot(m.x, m.z); if (d > 35) { m.x *= 35 / d; m.z *= 35 / d; }
  }
}
function tormaa(o, s) { for (const [x, z, r] of paikka.esteet) { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz), m = r + s; if (d < m && (r === KESKUS || (o.y || 0) < 3)) { const k = m / (d || 1); o.x = x + (dx || .01) * k; o.z = z + dz * k; } } }

// --- Oma liike lasketaan heti tällä laitteella, joten ohjaus ei viivästy huonollakaan yhteydellä ---
const napit = {}, ohja = {x: 0, z: 0}; let puskuri = 0, maalla = 0, kaanto = Math.PI, kallis = .36, katsottu = 0, tahde = 0;
function liiku(dt) {
  let x = ohja.x + (napit.oikea ? 1 : 0) - (napit.vasen ? 1 : 0), z = ohja.z + (napit.alas ? 1 : 0) - (napit.ylos ? 1 : 0); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } if (paneeli || tila !== 'peli') x = z = 0;
  const s = Math.sin(kaanto), c = Math.cos(kaanto), X = x * c + z * s, Z = -x * s + z * c, v = Math.min(1, Math.hypot(x, z)), k = 1 - Math.exp(-dt * (mina.ilma ? 5 : 13));
  mina.vx += (X * 9 - mina.vx) * k; mina.vz += (Z * 9 - mina.vz) * k; if (v > .1) { mina.r += kulma(Math.atan2(X, Z) - mina.r) * Math.min(1, dt * 12); mina.tanssi = 0; if (nyt() - katsottu > 900) kaanto -= x * dt * 1.25; }
  puskuri -= dt; maalla -= dt; if (puskuri > 0 && maalla > 0) { mina.vy = 10.4; puskuri = maalla = 0; mina.tanssi = 0; sfx.jump(); }
  mina.vy -= 25 * dt; mina.x += mina.vx * dt; mina.z += mina.vz * dt; mina.y += mina.vy * dt; mina.ilma = mina.y > .01; if (mina.y <= 0) { mina.y = 0; mina.vy = Math.max(0, mina.vy); maalla = .1; }
  tormaa(mina, .75); const d = Math.hypot(mina.x, mina.z); if (d > SADE - .8) { mina.x *= (SADE - .8) / d; mina.z *= (SADE - .8) / d; } mina.v = Math.hypot(mina.vx, mina.vz) / 9;
  if (mina.lataus < 4) { tahde += dt * (mina.ilma ? .4 : .85); if (tahde >= 1) { tahde = 0; mina.lataus++; } }
  if (W?.ph === 'peli' && tila === 'peli') for (const [i, q] of tavarat) if (Math.hypot(q.x - mina.x, q.z - mina.z) < 1.9 && Math.abs(q.h + .5 - (mina.y + 1.6)) < 2.3) {
    if (mina.lasti + pyydetyt.size >= 3) { if (nyt() - (mina.taysi || 0) > 2500) { mina.taysi = nyt(); ilmoita('Reppu on täynnä!\nVie tavarat keskelle.', 1300); } continue; }
    if (isanta()) { if (ota(0, i)) otettu(q); } else { pyydetyt.set(i, nyt()); toHost({t: 'ota', i, a: omaPaketti()}); otettu(q); peilaa(); } break; }
}
const otettu = q => { sfx.coin(); H.poks(q.x, q.h + .5, q.z, paikka.q.varit[0]); };
function pieraise() { if (tila !== 'peli' || paneeli) return; if (mina.lataus < 1) { sfx.no(); return; } mina.lataus--; mina.pn++; mina.tanssi = 0; mina.vy = mina.ilma ? Math.max(mina.vy, 0) * .3 + 10.6 : 13; mina.y += .02; maalla = 0; puhallusNakyy(mina, 1); if (isanta()) puhallus(mina.x, mina.z); }
function puhallusNakyy(q, vol) { q.pieru = 1; const s = Math.sin(q.r), c = Math.cos(q.r); H.pieru(q.x - s * .7, q.y + 1, q.z - c * .7, -s, -c); fart(.25 + R() * .6, vol); }
function tanssi() { if (tila === 'peli' && !mina.ilma && !paneeli) { mina.tanssi = mina.tanssi % 3 + 1; } }

// --- Nopea kaista: sijainnit 20 kertaa sekunnissa. Jokaisessa on lähettäjän oma kello, ja muut toistavat liikkeen
// pienellä puskurilla (viive kasvaa vain, jos yhteys pätkii). Näin liike on tasaista eikä myöhässä tullut paketti nykäise. ---
let lahetys = 0, wAika = 0;
const lippu = q => (q.ilma ? 1 : 0) | q.tanssi << 1 | q.lataus << 3, num = v => typeof v === 'number' && isFinite(v);
const omaPaketti = () => [oma(), Math.round(nyt()), pyor(mina.x), pyor(mina.y), pyor(mina.z), pyor(mina.r % 6.2832), lippu(mina), mina.pn, pyor(Math.min(1, mina.v))];
function vastaan(q, a) { // a = [tunnus, kello, x, y, z, suunta, liput, pierujen määrä, vauhti]
  if (!Array.isArray(a) || a.length < 9 || !a.every(num)) return false; const T0 = a[1], d = nyt() - T0; if (q.viimeT !== undefined && T0 <= q.viimeT) return false; q.viimeT = T0;
  if (q.ero === undefined || Math.abs(d - q.ero) > 1500) { q.ero = d; q.buf = []; q.rapina = 20; } q.ero = d < q.ero ? d : q.ero + (d - q.ero) * .004; q.rapina += (d - q.ero - q.rapina) * .06;
  q.buf.push({T: T0, x: rajaa(a[2], -40, 40), y: rajaa(a[3], 0, 30), z: rajaa(a[4], -40, 40), r: a[5], f: a[6] | 0, v: rajaa(a[8], 0, 1)}); if (q.buf.length > 30) q.buf.shift();
  const uusi = q.pn !== undefined && a[7] > q.pn; q.pn = a[7]; q.raaka = a; return uusi;
}
function saapui(q, a) { if (!vastaan(q, a)) return; const s = q.buf.at(-1); puhallusNakyy({...q, x: s.x, y: s.y, z: s.z, r: s.r}, .5); q.pieru = 1; if (isanta()) puhallus(s.x, s.z); }
function toista(q) { const b = q.buf; if (!b.length) return null; const t = nyt() - q.ero - rajaa(60 + q.rapina * 2.2, 70, 260); while (b.length > 2 && b[1].T <= t) b.shift(); const p = b[0], n = b[1]; if (!n) return p; const k = rajaa((t - p.T) / (n.T - p.T), 0, 1.6); if (Math.hypot(n.x - p.x, n.z - p.z) > 9) return n; return {x: p.x + (n.x - p.x) * k, y: Math.max(0, p.y + (n.y - p.y) * k), z: p.z + (n.z - p.z) * k, r: p.r + kulma(n.r - p.r) * Math.min(1, k), f: k > .5 ? n.f : p.f, v: n.v}; }
function verkkoon(dt) {
  if (net.mode === 'solo') return; lahetys += dt; if (lahetys < .05) return; lahetys = Math.min(.05, lahetys - .05);
  if (net.mode === 'guest') { toHostFast({t: 'p', a: omaPaketti()}); return; }
  const P = [omaPaketti()]; for (const q of pelaajat.values()) if (q.raaka) P.push([q.id, ...q.raaka.slice(1)]);
  const m = {t: 's', T: Math.round(nyt()), p: P, m: mokot.map(q => [q.id, pyor(q.x), pyor(q.y), pyor(q.z), pyor(q.r), (q.saalis ? 1 : 0) | (q.pyorryksissa > 0 ? 2 : 0)])}; for (const id of pelaajat.keys()) toPlayerFast(id, m);
}
const laheta = () => broadcast({t: 'w', w: W}), nimet = () => [[0, profiili()], ...[...pelaajat].map(([id, q]) => [id, q.p])];
const palaajat = new Map(); // tuttu laite -> pisteet, jos yhteys katkeaa hetkeksi
net.on = {
  joined(id, m, kuka) { const vanha = kuka && palaajat.get(kuka); const q = lisaaPelaaja(id, m.p); q.kuka = kuka; if (vanha) W.sc[id] = vanha; if (W.ph === 'peli' && W.m === 0) W.g = tavoite(W.r); toPlayer(id, {t: 'welcome', v: m.v, id, w: W, pl: nimet()}); broadcast({t: 'pl', pl: nimet()}, id); tahraa = true; ilmoita(`${q.p.n} tuli juhliin!`, 1600); sfx.flag(); huone(); },
  left(id) { const q = pelaajat.get(id); if (!q) return; if (q.kuka) palaajat.set(q.kuka, W.sc[id] || 0); delete W.sc[id]; delete W.ca[id]; poista(id); broadcast({t: 'pl', pl: nimet()}); tahraa = true; ilmoita(`${q.p.n} lähti juhlista.`, 1600); huone(); },
  fromPlayer(id, m) { const q = pelaajat.get(id); if (!q) return; if (m.t === 'p') saapui(q, m.a); else if (m.t === 'ota' && num(m.i)) { saapui(q, m.a); const s = q.buf.at(-1); if (s) { q.x = s.x; q.z = s.z; } if (!ota(id, m.i)) toPlayer(id, {t: 'ei', i: m.i}); } else if (m.t === 'look') { lisaaPelaaja(id, m.p); broadcast({t: 'pl', pl: nimet()}); huone(); } },
  fromHost(m) { if (m.t === 's') lukee(m); else if (m.t === 'w') uusiTila(m.w); else if (m.t === 'pl') nimilista(m.pl); else if (m.t === 'ei') { pyydetyt.delete(m.i); peilaa(); } else if (m.t === 'uni') { uni = !!m.on; if (uni) ilmoita('Isännän peli on taustalla.\nOdotetaan hetki…', 4000); } },
  lost(koodi, suljettu) { if (suljettu) { yksin('Isäntä lopetti juhlat.\nJatkat yksin.'); return; } palaa(koodi); }
};
let uni = false, palaan = 0;
function lukee(m) { if (!Array.isArray(m.p) || !Array.isArray(m.m)) return; for (const a of m.p) if (Array.isArray(a) && a[0] !== net.id) { const q = pelaajat.get(a[0]); if (q) saapui(q, a); }
  for (const a of m.m) if (Array.isArray(a) && a.every(num)) { let q = mokot.find(o => o.id === a[0]); if (!q) mokot.push(q = {id: a[0], buf: [], pn: 0}); vastaan(q, [a[0], m.T, a[1], a[2], a[3], a[4], a[5], 0, 0]); q.nahty = nyt(); } const elossa = new Set(m.m.map(a => a[0])); mokot = mokot.filter(q => elossa.has(q.id)); }
function nimilista(l) { if (!Array.isArray(l)) return; const on = new Set(); for (const e of l) if (Array.isArray(e) && num(e[0]) && e[0] !== net.id) { on.add(e[0]); const q = pelaajat.get(e[0]), p = siisti(e[1]); if (!q || q.p.n !== p.n || q.p.c !== p.c) lisaaPelaaja(e[0], p); } for (const id of [...pelaajat.keys()]) if (!on.has(id)) poista(id); huone(); hud(); }
function uusiTila(w) { if (!w || !juhla(w.f) || !Array.isArray(w.it)) return; const v = !paikka || paikka.id !== w.f || paikka.y !== w.y; W = w; const on = new Set(w.it.map(q => q[0])); for (const [i, t] of pyydetyt) if (!on.has(i) || nyt() - t > 1200) pyydetyt.delete(i); if (v) { edel = null; vaihda(w.f, w.y); } peilaa(); }
function sisaan(m) { for (const id of [...pelaajat.keys()]) poista(id); mokot = []; pyydetyt.clear(); edel = null; uni = false; nimilista(m.pl); uusiTila(m.w); huone(); }
function yksin(teksti) { for (const id of [...pelaajat.keys()]) poista(id); const o = omaId; W.sc = {0: W.sc[o] || 0}; W.ca = {0: W.ca[o] || 0}; omaId = 0; mokot = []; pyydetyt.clear(); seurId = Math.max(1, ...W.it.map(q => q[0])) + 1; if (W.ph === 'juhla') W.tl = 3; edel = null; peilaa(); huone(); if (teksti) ilmoita(teksti, 2600); }
let omaId = 0;
async function palaa(koodi) { // yhteys katkesi: yritetään itsestään uudelleen noin minuutin ajan
  const n = ++palaan; ilmoita('Yhteys katkesi.\nYhdistetään uudelleen…', 60000); for (let i = 0; i < 9; i++) { await new Promise(r => setTimeout(r, i ? 2500 + i * 700 : 700)); if (n !== palaan) return; try { const m = await join(koodi, profiili()); if (n !== palaan) return; omaId = net.id; sisaan(m); ilmoita('Takaisin juhlissa!', 1500); return; } catch { /* seuraava yritys */ } }
  if (n === palaan) yksin('Yhteys ei palannut.\nJatkat yksin.');
}

// --- Ohjaus ---
const NAPPAIMET = {ArrowUp: 'ylos', KeyW: 'ylos', ArrowDown: 'alas', KeyS: 'alas', ArrowLeft: 'vasen', KeyA: 'vasen', ArrowRight: 'oikea', KeyD: 'oikea', Space: 'hyppy', KeyF: 'pieru', KeyE: 'tanssi'};
const irti = () => { for (const k in napit) napit[k] = false; ohja.x = ohja.z = 0; sormet.clear(); const i = $('tatti').firstChild; i.style.transform = ''; $('tatti').style.left = $('tatti').style.top = $('tatti').style.bottom = ''; };
const teko = k => { if (k === 'hyppy') { if (mina.ilma && maalla <= 0) pieraise(); else puskuri = .14; } if (k === 'pieru') pieraise(); if (k === 'tanssi') tanssi(); };
addEventListener('keydown', e => { unlock(); if (e.target.matches?.('input')) return; if (e.key === 'Escape') { if (paneeli) sulje(); else if (tila === 'peli') avaaValikko(); return; } if (tila !== 'peli' || paneeli) return; if (e.code === 'KeyK') return avaaKalenteri(); const k = NAPPAIMET[e.code]; if (!k || e.ctrlKey || e.metaKey) return; e.preventDefault(); document.activeElement?.blur?.(); if (!napit[k]) { napit[k] = true; if (!e.repeat) teko(k); } });
addEventListener('keyup', e => { const k = NAPPAIMET[e.code]; if (k) napit[k] = false; });
addEventListener('blur', irti); for (const t of ['pointerdown', 'pointerup', 'touchend']) addEventListener(t, unlock, {passive: true});
const sormet = new Map(); // vasen puoli ohjaa, muualta vetämällä käännetään kameraa
kangas.addEventListener('pointerdown', e => { if (tila !== 'peli') return; try { kangas.setPointerCapture(e.pointerId); } catch { /* ei haittaa */ } const ohjaa = e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 && ![...sormet.values()].some(s => s.ohjaa); sormet.set(e.pointerId, {ohjaa, x: e.clientX, y: e.clientY}); if (ohjaa) { const t = $('tatti'), r = 60; t.style.left = `${rajaa(e.clientX - r, 4, innerWidth)}px`; t.style.top = `${rajaa(e.clientY - r, 4, innerHeight - 124)}px`; t.style.bottom = 'auto'; } });
kangas.addEventListener('pointermove', e => { const s = sormet.get(e.pointerId); if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (s.ohjaa) { const l = Math.hypot(dx, dy), k = l > 50 ? 50 / l : 1; ohja.x = Math.abs(dx) < 6 ? 0 : dx * k / 50; ohja.z = Math.abs(dy) < 6 ? 0 : dy * k / 50; $('tatti').firstChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; } else { kaanto -= dx * .0065; kallis = rajaa(kallis + dy * .004, .08, 1.1); s.x = e.clientX; s.y = e.clientY; katsottu = nyt(); } });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) kangas.addEventListener(t, e => { const s = sormet.get(e.pointerId); sormet.delete(e.pointerId); if (s?.ohjaa) { ohja.x = ohja.z = 0; const q = $('tatti'); q.firstChild.style.transform = q.style.left = q.style.top = q.style.bottom = ''; } });
let etaisyys = 12; kangas.addEventListener('wheel', e => { etaisyys = rajaa(etaisyys + Math.sign(e.deltaY), 7, 22); }, {passive: true});
for (const b of document.querySelectorAll('#ohjain button')) b.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); teko(b.dataset.n); });
document.addEventListener('contextmenu', e => { if (!e.target.closest('input,a,.koodi')) e.preventDefault(); }); for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault());

// --- Koko ruutu ja näytön hereillä pito ---
const kokona = () => document.fullscreenElement || document.webkitFullscreenElement, app = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone, osaaKoko = document.fullscreenEnabled || document.webkitFullscreenEnabled;
async function kokoRuutu() {
  if (!osaaKoko) { avaa('koko', 'KOKO RUUTU', el('p', {textContent: 'iPhonella peli avautuu koko ruudulle, kun lisäät sen Koti-valikkoon:'}), el('p', {textContent: '1. Avaa sivu Safarissa ja paina Jaa-painiketta.'}), el('p', {textContent: '2. Valitse Lisää Koti-valikkoon.'}), el('p', {textContent: '3. Avaa Juhlapeli uudesta kuvakkeesta.'})); return; }
  try { if (kokona()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const d = document.documentElement; await (d.requestFullscreen || d.webkitRequestFullscreen).call(d, {navigationUI: 'hide'}); } } catch { /* selain ei antanut lupaa */ }
}
const kokoNappi = () => { for (const b of document.querySelectorAll('.koko')) { b.textContent = kokona() ? 'Pieni ruutu' : 'Koko ruutu'; b.hidden = !kokona() && !!app(); b.onclick = kokoRuutu; } };
for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, () => { kokoNappi(); koko(); });
let asennus; addEventListener('beforeinstallprompt', e => { e.preventDefault(); asennus = e; $('asenna').hidden = false; }); $('asenna').onclick = () => { asennus?.prompt(); $('asenna').hidden = true; };
let hereilla; async function valvo() { try { if (tila === 'peli' && !document.hidden && (!hereilla || hereilla.released)) hereilla = await navigator.wakeLock?.request('screen'); } catch { /* ei lupaa */ } }
const syntyi = Date.now();
document.addEventListener('visibilitychange', () => { irti(); sleep(document.hidden); if (net.mode === 'host') broadcast({t: 'uni', on: document.hidden}); valvo(); edellinen = nyt(); if (!document.hidden && tila === 'alku' && !paneeli && Date.now() - syntyi > 6e5 && navigator.onLine) location.reload(); });
// Taustalla selain ei piirrä, mutta isäntä pitää maailman käynnissä muille.
setInterval(() => { if (document.hidden && net.mode === 'host' && tila === 'peli') { for (let i = 0; i < 10; i++) isannoi(.1); if (tahraa) { tahraa = false; laheta(); } lahetys = 1; verkkoon(0); } }, 1000);

// --- Valikot ---
let tila = 'alku', paneeli = null;
const el = (tag, o = {}, ...l) => { const e = Object.assign(document.createElement(tag), o); e.append(...l); return e; };
function avaa(nimi, otsikko, ...l) { const y = paneeli === nimi ? $('pSisus').scrollTop : 0; paneeli = nimi; irti(); $('pOtsikko').textContent = otsikko; $('pSisus').replaceChildren(...l); $('verho').hidden = false; $('pSisus').scrollTop = y; }
function sulje() { paneeli = null; $('verho').hidden = true; edellinen = nyt(); }
$('pSulje').onclick = sulje; $('verho').onclick = e => { if (e.target === $('verho')) sulje(); };
let ilmAjastin; function ilmoita(t, ms = 1500) { const i = $('ilmoitus'); i.textContent = t; i.classList.add('on'); clearTimeout(ilmAjastin); ilmAjastin = setTimeout(() => i.classList.remove('on'), ms); }

const tanaanN = () => tanaan(), seuraava = id => { const n = tanaanN(), y = ymd(n).y; return [...vuosi(y - 1), ...vuosi(y), ...vuosi(y + 1), ...vuosi(y + 2)].find(o => o.j.id === id && o.l >= n); };
const juhlaVuosi = o => o.j.id === 'uusivuosi' ? ymd(o.a).y + 1 : ymd(o.a).y;
function piirraKalenteriNappi() { const n = tanaanN(), o = lahin(n); $('kPaiva').textContent = ymd(n).d; $('kTeksti').textContent = `${o.j.nimi}: ${koska(o, n).toLowerCase()}`; }
let kk = null; // selattava kuukausi [vuosi, kuukausi]
function avaaKalenteri() {
  const n = tanaanN(), o = lahin(n), t = ymd(n); kk ||= [t.y, t.m]; const [Y, M] = kk, eka = dn(Y, M, 1), pituus = dn(M === 12 ? Y + 1 : Y, M === 12 ? 1 : M + 1, 1) - eka, kaikkiJ = [...vuosi(Y - 1), ...vuosi(Y)], kuun = kaikkiJ.filter(q => q.a < eka + pituus && q.l >= eka), selaa = s => () => { const k = Y * 12 + M - 1 + s; kk = [Math.floor(k / 12), k % 12 + 1]; avaaKalenteri(); };
  const ruudut = ['ma', 'ti', 'ke', 'to', 'pe', 'la', 'su'].map(d => el('span', {className: 'wd', textContent: d})); for (let i = (ymd(eka).wd + 6) % 7; i > 0; i--) ruudut.push(el('span', {className: 'ei'}));
  for (let d = 0; d < pituus; d++) { const q = kuun.filter(u => u.a <= eka + d && u.l >= eka + d).at(-1), nytkin = eka + d === n ? ' nyt' : ''; if (q) { const b = el('button', {className: q.j.aika + nytkin, textContent: d + 1, onclick: () => avaaJuhla(q)}); b.setAttribute('aria-label', `${d + 1}.${M}. ${q.j.nimi}`); ruudut.push(b); } else ruudut.push(el('span', {className: nytkin, textContent: d + 1})); }
  avaa('kalenteri', 'KALENTERI',
    el('div', {className: `lahin ${o.j.aika}`}, el('span', {textContent: 'Lähin juhla'}), el('h3', {textContent: o.j.nimi}), el('b', {textContent: `${koska(o, n)} ${paivina(o.a, o.l)}`}), el('span', {textContent: `${VUODENAJAT[o.j.aika]} · ${o.j.maa}`}), el('button', {className: 'kelt', textContent: 'KATSO JUHLA', onclick: () => avaaJuhla(o)})),
    el('div', {className: 'ajat'}, ...Object.keys(VUODENAJAT).map(a => [a, lahinAika(a, n)]).sort((p, q) => p[1].a - q[1].a).map(([a, q], i) => el('button', {className: a, onclick: () => avaaJuhla(q)}, el('b', {textContent: VUODENAJAT[a]}), el('span', {textContent: q.j.nimi}), el('span', {textContent: koska(q, n)}), ...(i ? [] : [el('em', {textContent: 'Lähimpänä'})])))),
    el('div', {className: 'kk'}, el('header', {}, el('button', {textContent: '‹', ariaLabel: 'Edellinen kuukausi', onclick: selaa(-1)}), el('h3', {textContent: `${KUUT[M - 1]} ${Y}`}), el('button', {textContent: '›', ariaLabel: 'Seuraava kuukausi', onclick: selaa(1)})), el('div', {className: 'ruudut'}, ...ruudut)),
    el('div', {className: 'lista'}, ...(kuun.length ? kuun.map(q => el('button', {className: q.j.aika, onclick: () => avaaJuhla(q)}, el('i'), el('span', {}, el('b', {textContent: q.j.nimi}), `${paivina(q.a, q.l)} · ${q.j.maa}`), ...(muisti.leimat[q.j.id] ? [el('em', {textContent: 'JUHLITTU'})] : []))) : [el('p', {textContent: 'Tässä kuussa ei ole juhlia kalenterissa.'})])),
    el('p', {textContent: `Leimoja ${Object.keys(muisti.leimat).filter(juhla).length}/${JUHLAT.length}. Leiman saa, kun juhlamittari täyttyy.`}));
}
function avaaJuhla(o) {
  const n = tanaanN(), saa = isanta(), taalla = paikka.id === o.j.id && W.y === juhlaVuosi(o);
  avaa('juhla', o.j.nimi.toUpperCase(), el('div', {className: `lahin ${o.j.aika}`}, el('b', {textContent: paivina(o.a, o.l)}), el('span', {textContent: `${koska(o, n)} · ${VUODENAJAT[o.j.aika]} · ${o.j.maa}`})), el('p', {textContent: o.j.tieto}), el('p', {textContent: `Näissä juhlissa kerätään ${o.j.esine}.`}),
    el('button', {className: 'iso kelt', disabled: !saa && !taalla, textContent: taalla ? 'JUHLIMAAN!' : saa ? 'JUHLI TÄTÄ NYT' : 'Isäntä valitsee juhlan', onclick() { sulje(); if (!taalla) aloitaJuhla(o); if (tila === 'alku') aloita(); }}), el('button', {textContent: 'Takaisin kalenteriin', onclick: avaaKalenteri}));
}
function aloitaJuhla(o) { const sc = W?.sc || {}; pyydetyt.clear(); W = uusiMaailma(o.j.id, juhlaVuosi(o)); if (net.mode === 'host') W.sc = sc; mokot = []; edel = null; vaihda(W.f, W.y); mina.x = 0; mina.z = 17; mina.y = 0; peilaa(); if (net.mode === 'host') laheta(); }
function nimikentta() { return el('label', {}, 'Nimesi pelissä (keksi lempinimi)', el('input', {id: 'nimi', maxLength: 12, value: muisti.nimi, autocomplete: 'off', oninput() { muisti.nimi = this.value.trim() || 'Juhlija'; talleta(); }, onchange: muuttui})); }
function muuttui() { mina.p = profiili(); pue(mina); reppu(mina, mina.lasti); if (net.mode === 'guest') toHost({t: 'look', p: profiili()}); else if (net.mode === 'host') broadcast({t: 'pl', pl: nimet()}); hud(); }
function varit() { return ASUT.map((a, i) => { const b = el('button', {className: 'vari', textContent: muisti.asu === i ? '✓' : '', onclick() { muisti.asu = i; talleta(); muuttui(); piirraVarit(); if (paneeli === 'valikko') avaaValikko(); fart(.2, .7, 'short'); }}); b.style.background = a.paa; b.setAttribute('aria-label', a.nimi); b.setAttribute('aria-pressed', muisti.asu === i); return b; }); }
const piirraVarit = () => $('varit').replaceChildren(...varit());
function avaaValikko() {
  const kytkin = (k, s, t) => el('button', {textContent: `${t}: ${muisti[k] ? 'päällä' : 'pois'}`, onclick() { muisti[k] = !muisti[k]; sound[s] = muisti[k]; talleta(); avaaValikko(); }}), v = el('div', {id: 'varit'}, ...varit()); v.removeAttribute('id'); v.className = 'rivi'; for (const b of v.children) b.style.flex = '0 0 48px';
  avaa('valikko', 'VALIKKO', el('button', {className: 'iso kelt', textContent: 'JATKA', onclick: sulje}), el('div', {className: 'rivi'}, el('button', {className: 'koko'}), kytkin('aani', 'on', 'Äänet'), kytkin('musiikki', 'music', 'Musiikki')), el('div', {className: 'rivi'}, el('button', {className: 'pink', textContent: net.mode === 'solo' ? 'KAVEREIDEN KANSSA' : 'KUTSU KAVEREITA', onclick: () => net.mode === 'solo' ? avaaKaverit() : avaaHuone()}), el('button', {textContent: 'KALENTERI', onclick: avaaKalenteri}), el('button', {textContent: 'LOPETA', onclick: lopeta})), nimikentta(), v,
    el('p', {textContent: 'Kerää juhlatavaroita ja vie ne keskelle hohtavaan kehään. Kun mittari täyttyy, juhlat räjähtävät käyntiin! Harmaat mököttäjät varastavat tavaroita: pieru puhaltaa ne pois.'}), el('p', {textContent: 'Näppäimet: nuolet tai WASD liikkuu, välilyönti hyppää, F pieraisee (ilmassakin!), E tanssii, hiirellä vetämällä kamera kääntyy.'})); kokoNappi();
}
function qr(t) { const q = window.qrcode(0, 'M'); q.addData(t); q.make(); const d = el('div', {className: 'qr'}); d.innerHTML = q.createSvgTag({cellSize: 4, margin: 12, scalable: true}); d.setAttribute('role', 'img'); d.setAttribute('aria-label', 'QR-koodi'); return d; }
function avaaKaverit(koodi = '') {
  const virhe = el('p', {className: 'virhe'}), kentta = el('input', {id: 'koodi', placeholder: 'KOODI', maxLength: 5, value: koodi, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false}); virhe.setAttribute('role', 'alert'); kentta.setAttribute('aria-label', 'Juhlien koodi');
  const tyo = async (b, sana, f, sitten) => { virhe.textContent = ''; const v = b.textContent; tee.disabled = mene.disabled = true; b.textContent = sana; palaan++; try { const r = await f(); if (paneeli !== 'kaverit') { leave(); huone(); return; } sitten(r); } catch (e) { virhe.textContent = e.message; } tee.disabled = mene.disabled = false; b.textContent = v; };
  const tee = el('button', {className: 'iso kelt', textContent: 'JÄRJESTÄ JUHLAT', onclick() { tyo(tee, 'JÄRJESTETÄÄN…', () => host(), () => { if (tila === 'alku') aloita(); huone(); avaaHuone(); }); }});
  const mene = el('button', {className: 'iso pink', textContent: 'LIITY', onclick() { tyo(mene, 'LIITYTÄÄN…', () => join(kentta.value, profiili()), m => { omaId = net.id; sisaan(m); if (tila === 'alku') aloita(); sulje(); ilmoita(`Tervetuloa juhliin!`, 1800); }); }}); kentta.onkeydown = e => { if (e.key === 'Enter') mene.click(); };
  avaa('kaverit', 'KAVEREIDEN KANSSA', el('p', {textContent: `Samoihin juhliin mahtuu ${PELAAJIA} pelaajaa. Vain koodin saaneet pääsevät mukaan.`}), nimikentta(), tee, el('h3', {textContent: 'Saitko koodin?'}), kentta, mene, virhe);
}
const pinggi = () => net.ping ? `Viive isäntään ${net.ping} ms, ${{direct: 'suoraan laitteesta toiseen', relay: 'välityspalvelimen kautta (hitaampi)'}[net.route] || 'reittiä etsitään'}.` : '';
function avaaHuone() { const l = `${SIVU}#j-${net.code}`, k = el('button', {textContent: 'KOPIOI LINKKI', onclick() { navigator.clipboard?.writeText(l).then(() => { k.textContent = 'KOPIOITU!'; }, () => { k.textContent = l; }); }});
  avaa('huone', 'JUHLIEN KOODI', el('p', {textContent: 'Kaverit pääsevät mukaan tällä koodilla tai kuvaamalla QR-koodin:'}), el('div', {className: 'koodi', textContent: net.code}), qr(l), k, el('p', {textContent: `Juhlijat ${pelaajat.size + 1}/${PELAAJIA}: ${[muisti.nimi, ...[...pelaajat.values()].map(q => q.p.n)].join(', ')}`}), el('p', {textContent: net.mode === 'host' ? 'Sinä olet isäntä. Pidä peli auki, muuten juhlat loppuvat kaikilta.' : pinggi()}), el('button', {className: 'iso kelt', textContent: 'JUHLIMAAN!', onclick: sulje})); }
function huone() { const b = $('huone'); b.hidden = net.mode === 'solo'; b.textContent = `${net.code} · ${pelaajat.size + 1}/${PELAAJIA}${net.ping ? ` · ${net.ping} ms` : ''}`; if (paneeli === 'huone') avaaHuone(); }
setInterval(() => { if (net.mode === 'guest') { const b = $('huone'); b.textContent = `${net.code} · ${pelaajat.size + 1}/${PELAAJIA}${net.ping ? ` · ${net.ping} ms` : ''}`; if (silence() > 4000 && !uni) ilmoita('Yhteys pätkii…', 1500); } if (net.mode === 'host' && W) try { sessionStorage.setItem('juhla-isanta', JSON.stringify({koodi: net.code, W, k: [...palaajat, ...[...pelaajat.values()].filter(q => q.kuka).map(q => [q.kuka, W.sc[q.id] || 0])], aika: Date.now()})); } catch { /* ei muistia */ } }, 1000);
let hudAvain = ''; const vihjeet = {};
function hud() {
  if (!W || !paikka) return; const me = oma(), n = mina.lasti + pyydetyt.size, l = [[mina.p, W.sc[me] || 0], ...[...pelaajat.values()].map(q => [q.p, W.sc[q.id] || 0])].sort((p, q) => q[1] - p[1]), juhlii = W.ph === 'juhla';
  const vihje = juhlii ? 'Tanssi! TANSSI-napista vaihtuu liike.' : n >= 3 || (n && !vihjeet.vie) ? 'Vie tavarat keskelle hohtavaan kehään!' : !vihjeet.vie ? `Kerää ${paikka.vj.esine}!` : ''; if (W.sc[me]) vihjeet.vie = 1;
  const k = JSON.stringify([W.f, W.m, W.g, W.r, W.ph, l.map(q => [q[0].n, q[0].c, q[1]]), vihje]); if (k === hudAvain) return; hudAvain = k;
  $('mNimi').textContent = paikka.vj.nimi; $('mPalkki').firstChild.style.width = `${juhlii ? 100 : W.m / W.g * 100}%`; $('mLuku').textContent = juhlii ? 'JUHLAT!' : `${W.m}/${W.g} · kierros ${W.r}`; $('mPalkki').setAttribute('aria-valuenow', W.m); $('mPalkki').setAttribute('aria-valuemax', W.g); $('vihje').textContent = vihje;
  $('pisteet').replaceChildren(...l.map(([p, s]) => { const e = el('li', {}, el('span', {textContent: p.n}), el('b', {textContent: s})); e.style.setProperty('--c', ASUT[p.c].paa); return e; }));
}
function piirraAlku() { const j = paikka.vj, o = seuraava(j.id); $('alkuJuhla').replaceChildren(el('b', {textContent: j.nimi}), `${lahin(tanaanN()).j.id === j.id ? 'Lähin juhla kalenterissa. ' : ''}${koska(o, tanaanN())} · ${VUODENAJAT[j.aika]} · ${j.maa}`); }
function aloita() { tila = 'peli'; document.body.dataset.tila = 'peli'; Object.assign(mina, {x: 0, y: 0, z: 17, vx: 0, vz: 0, vy: 0, r: Math.PI, tanssi: 0}); kaanto = 0; kallis = .34; unlock(); valvo(); hudAvain = ''; hud(); edellinen = nyt(); }
function lopeta() { palaan++; leave(); try { sessionStorage.removeItem('juhla-isanta'); } catch { /* ei muistia */ } for (const id of [...pelaajat.keys()]) poista(id); huone(); sulje(); tila = 'alku'; document.body.dataset.tila = 'alku'; $('jatka').hidden = true; const o = lahin(); aloitaJuhla(o); hereilla?.release?.().catch(() => {}); hereilla = null; $('ilmoitus').classList.remove('on'); }
$('pelaa').onclick = aloita; $('kaverit').onclick = () => avaaKaverit(); $('kalenteri').onclick = () => { kk = null; avaaKalenteri(); }; $('valikko').onclick = avaaValikko; $('huone').onclick = avaaHuone;

// --- Kuva ---
let edellinen = nyt(), aika = 0, raketti = 0; const kohde = new T.Vector3(0, 3, 17), kp = new T.Vector3();
function kameraan(dt) {
  if (tila === 'alku') { const pysty = innerWidth < innerHeight, s = rauha ? 0 : Math.sin(aika * .25) * 1.6; kohde.set(0, 3, 17); kamera.position.set((pysty ? 0 : -1.6) + s, pysty ? 5.6 : 4.2, pysty ? 32 : 28.4); kamera.lookAt(pysty ? 0 : -3.4, pysty ? -1.4 : 4.4, 10); return; }
  const k = 1 - Math.exp(-dt * 14); kohde.x += (mina.x - kohde.x) * k; kohde.z += (mina.z - kohde.z) * k; kohde.y += (mina.y * .75 + 3.1 - kohde.y) * (1 - Math.exp(-dt * 7)); const juhlii = W?.ph === 'juhla', tahto = etaisyys + (juhlii ? 5 : 0) + (innerWidth < innerHeight ? 2 : 0), c = Math.cos(kallis);
  const lahella = u => paikka.puut.some(([x, z]) => Math.hypot(kohde.x + Math.sin(kaanto) * c * u - x, kohde.z + Math.cos(kaanto) * c * u - z) < 4.4); let e = tahto; while (e > 5 && lahella(e)) e -= .5;
  kp.set(kohde.x + Math.sin(kaanto) * c * e, kohde.y + Math.sin(kallis) * e, kohde.z + Math.cos(kaanto) * c * e); const d = Math.hypot(kp.x, kp.z); if (d < 7.4) { kp.x *= 7.4 / (d || 1); kp.z *= 7.4 / (d || 1); } if (d > 37) kp.y = Math.max(kp.y, 3 + (d - 36) * .75); kamera.position.lerp(kp, 1 - Math.exp(-dt * 16)); kamera.lookAt(kohde.x, kohde.y + (juhlii ? 2 : .3), kohde.z);
}
let hidas = 0, mitattu = 0;
function kuvaan(ms) {
  requestAnimationFrame(kuvaan); const raaka = (ms - edellinen) / 1000, dt = rajaa(raaka, 0, .05); edellinen = ms; if (!paikka || !W) return; aika += dt;
  if (!omaLaatu && raaka < .3 && !document.hidden) { hidas += raaka; if (++mitattu >= 80) { const ka = hidas / mitattu; if (ka > .026 && laatu < LAADUT.length - 1) { laatu++; if (laatu === 3) { aurinko.castShadow = false; } koko(); } hidas = mitattu = 0; } }
  if (tila === 'peli') { liiku(dt); if (isanta() && !(paneeli && net.mode === 'solo')) isannoi(Math.min(.25, raaka)); if (tahraa) { tahraa = false; peilaa(); if (net.mode === 'host') laheta(); } verkkoon(raaka); }
  const juhlii = W.ph === 'juhla' && tila === 'peli', q = paikka;
  // omat ja muiden hahmot
  for (const p of [mina, ...pelaajat.values()]) { if (p !== mina) { const s = toista(p); if (s) { p.x = s.x; p.y = s.y; p.z = s.z; p.r = s.r; p.v = s.v; p.ilma = !!(s.f & 1); p.tanssi = s.f >> 1 & 3; p.lataus = s.f >> 3 & 7; } } p.pieru = Math.max(0, p.pieru - dt * 3); p.h.position.set(p.x, p.y + .08, p.z); p.h.rotation.y = tila === 'alku' && p === mina ? .1 + Math.sin(aika * .8) * .25 : p.r; liikuta(p.h, {v: p.v, ilmassa: p.ilma, tanssi: tila === 'alku' ? 3 : p.tanssi || (juhlii && p.v < .1 ? 1 : 0), pieru: p.pieru, t: aika + p.id, lataus: p.lataus}); }
  for (const v of q.vieraat) liikuta(v.h, {v: 0, tanssi: juhlii ? 1 : v.laji, t: aika * (juhlii ? 1.25 : .8) + v.i * .37}); if (juhlii) for (const v of q.vieraat) v.h.position.y = .1 + Math.abs(Math.sin(aika * 5 + v.i)) * 1.1; else for (const v of q.vieraat) v.h.position.y = .1;
  for (const m of mokot) { let g = mokoMallit.get(m.id); if (!g) { g = mokottaja(); g.saalis = esine(); g.saalis.position.y = 3.2; g.add(g.saalis); kohtaus.add(g); mokoMallit.set(m.id, g); } let s = m, f = (m.saalis ? 1 : 0) | (m.pyorryksissa > 0 ? 2 : 0); if (m.buf) { s = toista(m) || {x: 0, y: -9, z: 0, r: 0}; f = s.f; } g.position.set(s.x, s.y + .08 + (f & 2 ? 0 : Math.abs(Math.sin(aika * 7 + m.id)) * .22), s.z); g.rotation.y = s.r; g.runko.rotation.z = f & 2 ? Math.sin(aika * 12) * .5 : Math.sin(aika * 7 + m.id) * .07; g.saalis.visible = !!(f & 1); }
  for (const [id, g] of mokoMallit) if (!mokot.some(m => m.id === id)) { if (tila === 'peli') H.poks(g.position.x, 2, g.position.z, '#8d93a8', 16); kohtaus.remove(g); mokoMallit.delete(id); }
  for (const t of tavarat.values()) { t.g.rotation.y = aika * 1.6 + t.i; t.g.position.y = t.h + Math.sin(aika * 2.4 + t.i) * .18; const n = tila === 'peli'; t.g.visible = t.s.visible = n; }
  for (const l of q.liikkuvat) l.liike(l.g, rauha ? aika * .4 : aika, dt); if (q.saa) { const u = q.saa.material.uniforms; u.t.value = aika; u.kes.value.copy(tila === 'alku' ? kohde : mina.h.position); }
  q.keha.material.opacity = .45 + Math.sin(aika * 4) * .2 + (mina.lasti ? .25 : 0); q.keha.scale.setScalar(1 + Math.sin(aika * 2) * .012); q.pilvet.rotation.y = aika * .004;
  if (juhlii || (tila === 'alku' && q.q.raketit)) { raketti -= dt; if (raketti <= 0) { raketti = juhlii ? .32 : 1.7; const a = R() * 6.28, r = 6 + R() * 16, x = Math.sin(a) * r, z = tila === 'alku' ? -12 - R() * 14 : Math.cos(a) * r, y = 13 + R() * 9; H.pamaus(x, y, z, q.q.varit, juhlii ? 60 : 46); if (juhlii) { if (R() < .7) sfx.boom(); H.konfetti(Math.sin(a * 3) * 9, 1, Math.cos(a * 3) * 9, q.q.varit, 24, 11); if (q.q.jauhe) H.pieru(Math.sin(a) * 9, 2, Math.cos(a) * 9, 0, 0, 10); if (R() < .12) fart(R(), .4); } } if (juhlii && q.q.vesi) for (let i = 0; i < 2; i++) { const a = aika * 2 + i * Math.PI; H.suihku(Math.sin(a) * 7, .5, Math.cos(a) * 7, -Math.sin(a) * 2, -Math.cos(a) * 2); } if (juhlii && q.q.tuli) H.liekki(Math.sin(aika * 3) * 7.5, .3, Math.cos(aika * 3) * 7.5, 1.2); }
  keskivalo.intensity = q.tai.valo * (1 + (juhlii ? Math.sin(aika * 9) * .35 + .4 : Math.sin(aika * 11) * .04)); if (juhlii) keskivalo.color.set(q.q.varit[(aika * 2 | 0) % q.q.varit.length]); else keskivalo.color.set('#ffc070');
  H.paivita(dt); kameraan(dt); taivas.position.copy(kamera.position); const s = q.suunta, x = Math.round(kohde.x * .8), z = Math.round(kohde.z * .8); aurinko.position.set(x + s.x * 60, s.y * 60, z + s.z * 60); aurinko.target.position.set(x, 0, z);
  piirturi.render(kohtaus, kamera);
}

// --- Käynnistys ---
function kaynnista() {
  const o = lahin(); W = uusiMaailma(o.j.id, juhlaVuosi(o)); vaihda(W.f, W.y); piirraKalenteriNappi(); setInterval(piirraKalenteriNappi, 60000); piirraVarit(); kokoNappi(); requestAnimationFrame(kuvaan); setTimeout(() => $('lataus').classList.add('pois'), 60);
  try { const v = JSON.parse(sessionStorage.getItem('juhla-isanta') || 'null'); if (v && Date.now() - v.aika < 18e5 && juhla(v.W?.f)) { const b = $('jatka'); b.hidden = false; b.textContent = `JATKA JUHLIA ${v.koodi}`; b.onclick = async () => { b.disabled = true; b.textContent = 'AVATAAN UUDESTAAN…'; try { for (const [k, s] of v.k || []) palaajat.set(k, s); await host(v.koodi); W = {...v.W, ca: {}, sc: {0: v.W.sc[0] || 0}}; seurId = 1 + Math.max(0, ...W.it.map(q => q[0])); edel = null; if (paikka.id !== W.f || paikka.y !== W.y) vaihda(W.f, W.y); aloita(); peilaa(); huone(); b.hidden = true; } catch (e) { b.textContent = e.message || 'Ei onnistunut'; } b.disabled = false; }; } } catch { /* ei jatkettavaa */ }
  const linkki = () => { const m = location.hash.match(/^#j-([A-Z0-9]{5})$/i); if (m && net.mode === 'solo') { history.replaceState(null, '', location.pathname); avaaKaverit(cleanCode(m[1])); } }; linkki(); addEventListener('hashchange', linkki);
  window.__juhla = {katkaise, mina, pelaajat, net, tavarat, piirturi, get W() { return W; }, get paikka() { return paikka; }, get mokot() { return mokot; }, get tila() { return tila; }, vaihda: id => aloitaJuhla(seuraava(id)), laatu(n) { omaLaatu = true; laatu = n; aurinko.castShadow = n < 3; koko(); }, kaanna(a, b, e) { kaanto = a; if (b !== undefined) kallis = b; if (e) etaisyys = e; katsottu = 1e15; }, tahraa() { tahraa = true; }};
}
// Fontit ensin, jotta LIFE-merkki ja nimilaput piirtyvät oikealla kirjasimella.
setTimeout(() => Promise.race([document.fonts.load('40px Lilita'), new Promise(r => setTimeout(r, 1500))]).then(kaynnista, kaynnista), 30);
