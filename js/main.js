// Juhlapeli: pelin kulku, ohjaus, isometrinen kamera, moninpeli ja valikot. Tehtävät ovat tiedostossa tehtavat.js.
import * as T from '../vendor/three.min.js';
import {JUHLAT, VUODENAJAT, KUUT, juhla, vuosi, lahin, lahinAika, tanaan, ymd, dn, paivina, koska, vaihe, auki, avoimet, ENNEN, JALKEEN} from './juhlat.js';
import {ASUT, PALLOT, mokottaja, hehkuKorkeus, hehkuVoima, purku} from './palikat.js';
import {rakenna, hattu, TEEMAT, TAIVAAT, LYHDYT, valolyhty} from './teemat.js';
import {TEHTAVAT, teeKasvit} from './tehtavat.js';
import {TARINAT} from './tarinat.js';
import {TIEDOT} from './tieto.js';
import {TUOTTEET, LAJIT, TAHTIVARIT, JALJET, tuote, selka} from './kauppa.js';
import {Maasto, Lehdet, tausta, meri, reunat, pohjakuva, sisalla, aikaU, KOOT, kumpu} from './maasto.js';
import {arkki, Joukko, asentoNyt, muotokuva, vapautaMuut, kuvake, savy, varjoSuunta, CP, SP} from './spritet.js';
import {valo, salama, paivitaValot, valoja, U as VU} from './valot.js';
import {kuvaa, ilma, valotus} from './kuvaus.js';
import * as N from './nayttamo.js';
import * as H from './hiukkaset.js';
import * as I from './ilotulitus.js';
import {net, host, join, leave, broadcast, toHost, toPlayer, toHostFast, toPlayerFast, silence, katkaise, PELAAJIA} from './verkko.js';
import {cleanCode} from './sanat.js';
import {unlock, sleep, sound, sfx, setTune, huuto, savel} from './aanet.js';
const TESTI = !!globalThis.JUHLA_TESTI; // kokeiluversio: kaikki juhlat auki kalenterista. Julkaistussa pelissä tätä ei ole.
const SIVU = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : 'https://pierupojat.fi/juhlapeli/';
const $ = id => document.getElementById(id), nyt = () => performance.now(), rajaa = (v, a, b) => Math.max(a, Math.min(b, v)), pyor = v => Math.round(v * 100) / 100, R = Math.random, yksi = a => a[R() * a.length | 0], hyp = Math.hypot;
const kulma = d => Math.atan2(Math.sin(d), Math.cos(d)), rauha = matchMedia('(prefers-reduced-motion: reduce)').matches, kosketus = matchMedia('(pointer: coarse)').matches, num = v => typeof v === 'number' && isFinite(v);

// --- Tallennus: vain tämän selaimen muistiin ---
const muisti = {nimi: 'Juhlija', asu: 0, aani: true, musiikki: true, leimat: {}, kolikot: 0, omat: {}, h: '', b: '', f: '', j: '', opit: {}, pv: {n: 0, purku: 0, juhla: 0}, tarina: {}, siemen: R() * 4e9 | 0};
try { Object.assign(muisti, JSON.parse(localStorage.getItem('juhlapeli') || '{}')); } catch { /* ei muistia */ }
const talleta = () => { try { localStorage.setItem('juhlapeli', JSON.stringify(muisti)); } catch { /* ei muistia */ } };
sound.on = muisti.aani; sound.music = muisti.musiikki;
const ok = (l, id) => tuote(l + ':' + id) ? id : ''; // vieraan laitteen lähettämä tieto siistitään aina
const profiili = () => ({n: muisti.nimi, c: muisti.asu, h: muisti.h, b: muisti.b, f: muisti.f, j: muisti.j, s: muisti.siemen >>> 0});
const siisti = p => ({n: String(p?.n || 'Juhlija').slice(0, 12), c: ASUT[p?.c] ? p.c : 0, h: ok('h', p?.h), b: ok('b', p?.b), f: ok('f', p?.f), j: ok('j', p?.j), s: num(p?.s) ? p.s >>> 0 : 1});
const kolikoita = (n, teksti = '') => { muisti.kolikot += n; talleta(); sfx.buy(); $('kolikot').textContent = muisti.kolikot; const e = $('kolikkoNappi'); e.classList.remove('hyppy'); void e.offsetWidth; e.classList.add('hyppy'); if (teksti) ilmoita(`+${n} kolikkoa\n${teksti}`, 2000); };
const paiva = () => { const n = tanaanN(); if (muisti.pv.n !== n) muisti.pv = {n, purku: 0, juhla: 0}; return muisti.pv; };
const PURKURAJA = 24, JUHLARAJA = 5; // montako kolikkoa aukiolta ja palkittua juhlaa päivässä

// --- Näyttämö ---
const kangas = $('kuva'), piirturi = new T.WebGLRenderer({canvas: kangas, antialias: false, powerPreference: 'high-performance'});
piirturi.shadowMap.enabled = true; piirturi.shadowMap.type = T.PCFShadowMap; piirturi.shadowMap.autoUpdate = false; piirturi.toneMapping = T.NeutralToneMapping; piirturi.toneMappingExposure = 1.05; piirturi.info.autoReset = false;
const kohtaus = new T.Scene(), kamera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 190), aurinko = new T.DirectionalLight('#fff', 2), taivasvalo = new T.HemisphereLight('#fff', '#888', 1.5), tausta_ = tausta(), TU = tausta_.material.uniforms;
aurinko.castShadow = true; aurinko.shadow.mapSize.setScalar(kosketus ? 1536 : 2048); Object.assign(aurinko.shadow.camera, {left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 130}); aurinko.shadow.bias = -.0006; aurinko.shadow.normalBias = .05;
kohtaus.add(aurinko, aurinko.target, taivasvalo, tausta_, H.kuutiot, N.lava, N.hehkut, I.ilotulitus, I.heijastus);
// Laatu säätyy itse: ensin piirtotarkkuus, sitten varjot ja hiukkaset. Tavoite on sulava liike myös edullisella tabletilla.
let laatu = kosketus ? 1 : 0, omaLaatu = false, ppu = 30, puolikas = 11.5, zoom = 1; const LAADUT = [2, 1.35, 1.1, .9, .72];
function koko() { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, LAADUT[laatu]); piirturi.setPixelRatio(pr); piirturi.setSize(w, h, false); I.maara.k = [1, .8, .65, .5, .4][laatu]; valoja.max = [12, 10, 8, 6, 5][laatu]; piirturi.shadowMap.needsUpdate = true; rajaus(); }
function rajaus() { const w = innerWidth, h = innerHeight, a = w / h, hh = puolikas * zoom * (a < 1 ? 1.35 : a < 1.3 ? 1.1 : 1); kamera.top = hh; kamera.bottom = -hh; kamera.left = -hh * a; kamera.right = hh * a; kamera.updateProjectionMatrix(); ppu = h * piirturi.getPixelRatio() / (2 * hh); hehkuKorkeus.value = N.hehkuH.value = ppu; if (paikka?.saa) paikka.saa.material.uniforms.h.value = ppu; TU.k.value.x = a; }
addEventListener('resize', () => koko());

let paikka = null, teht = null; // nykyinen juhlapaikka ja sen tehtävä
const arkit = new Map(), kaytossa = new Set();
function joukko(avain, asu, h, jako = 2) { let q = arkit.get(avain + jako); if (!q) { const a = arkki(piirturi, avain, asu, h, jako); kaytossa.add(a.avain); q = {j: new Joukko(a, kohtaus), a}; arkit.set(avain + jako, q); } return q; }
const pelaajaArkki = (p, oma) => { const h = p.h || paikka.id, b = p.b, A = ASUT[p.c]; return joukko(`p${p.c}|${h}|${b}`, b ? {...A, nimi: A.nimi, selka: {id: b, f: selka(b)}} : A, hattu(h), oma ? 1 : 2); };
const VIERAAT = {lucia: () => ({nimi: 'Kuorolainen', paa: '#f2c79a', vartalo: '#ffffff', raajat: '#ffffff', lisa: () => {}}), henki0: () => ({nimi: 'Henki0', paa: '#bfeaff', vartalo: '#8fd0ff', raajat: '#d8f4ff', lisa: k => { for (const s of [-1, 1]) k.b(.4, .4, .06, '#2a5a9c', s * .26 + .03, .8, .7, {rx: -.14, r: .1}); }}), henki1: () => ({nimi: 'Henki1', paa: '#ffd8f4', vartalo: '#e8a8ff', raajat: '#fff0fc', lisa: k => { for (const s of [-1, 1]) k.b(.4, .4, .06, '#7a2a8a', s * .26 + .03, .8, .7, {rx: -.14, r: .1}); }})};
function spritenArkki(n) { if (VIERAAT[n]) return joukko(n, VIERAAT[n](), n === 'lucia' ? hattu('lucia') : n === 'henki0' ? hattu('kuolleet') : null); const i = +n.slice(-1) || 0; return joukko('v' + i + paikka.id, ASUT[(i + 1) % 4], hattu(paikka.id)); }

const LEHDET = {hanami: [1300, ['#ff9cc4', '#ffb8d6', '#ffd6e6', '#fff']], isa: [900, ['#e0672a', '#f0b030', '#c94f2a', '#a8803a']], kiitos: [900, ['#e0672a', '#f0b030', '#c94f2a', '#a8803a']], halloween: [700, ['#e0672a', '#f0b030', '#8a4a2a']], kuolleet: [800, ['#ff9a1f', '#ffc23a', '#ff6a2a']], vappu: [900, ['#ffd21f', '#2277ea', '#3fae3a', '#e23fd2', '#fff']], karnevaali: [500, ['#e23fd2', '#ffd21f', '#2ad0c8']], patrik: [500, ['#3fae3a', '#8fe07a', '#ffc928']], aiti: [300, ['#fff', '#ff9cc4']], kevatjuhla: [500, ['#fff', '#eef4ff', '#ffe98a']]};
function pohjanKuva(p, id, aukio) { const q = p.q, v = p.maa.v; return pohjakuva(p.maa.t, v, (P, kiveys) => { const e = p.iso ? 1.5 : 1, [px, pz] = p.pp, rata = !aukio && TEHTAVAT[id].rata; if (rata || p.laji === 'tahdet' || p.laji === 'vesi') return; const kylla = !(id === 'kekri' || id === 'aiti') || aukio; if (kylla) kiveys((x, z, r) => hyp(x, z) < 10.6 * e + r * 1.4 || (Math.abs(x - z) < 2.2 + r && x + z > -26 * e && x + z < 76) || (hyp(x - px, z - pz) < 6.4 * e)); if (kylla) { const c = q.varit; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832; P(Math.sin(a) * 9.9 * e, Math.cos(a) * 9.9 * e, .5, .5, c[i % c.length]); } for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const a = i * 1.5708 + .785; P(Math.sin(a) * (2 + j * 1.5), Math.cos(a) * (2 + j * 1.5), .5, .5, c[(i + j) % c.length]); } if (id === 'holi' && !aukio) { for (let x = -17; x < 17; x += .5) for (let z = -17; z < 17; z += .5) if (hyp(x, z) < 16.9) P(x, z, .5, .5, (Math.round(x) + Math.round(z)) % 2 ? '#f6f1ea' : '#ece5da'); } } }, p.mitat); }

function vaihda(id, y, tapa = 'juhla') { // rakentaa uuden saaren
  if (paikka) { kohtaus.remove(paikka.g); purku(paikka.g); paikka.maasto.pois(); for (const q of arkit.values()) q.j.pois(); arkit.clear(); }
  N.tyhjaa(); I.tyhjenna(); H.tyhjenna(); lyhdyt.length = 0; kaytossa.clear(); const aukio = tapa !== 'juhla'; teht = TEHTAVAT[aukio ? 'aukio' : id]; const p = rakenna(id, y, {aukio, rata: teht.rata || 0}), g = new T.Group(), t = p.tai; paikka = {...p, g, id, y, tapa, aukio, vj: juhla(id)};
  paikka.mitat = p.iso ? p.laji === 'vesi' ? KOOT.vesi : KOOT.iso : KOOT.pieni; g.add(p.kiintea, p.patsas); if (p.maisema) g.add(p.maisema); const m = paikka.maasto = new Maasto(p.laji, pohjanKuva(paikka, id, aukio), p.vesi, paikka.mitat); lyhtyT.fill(0); A.maasto = m; m.u.hehkuva.value = t === TAIVAAT.yö ? .22 : 0; g.add(m.g); if (p.laji === 'tahdet') m.g.position.y = -3;
  if (p.meri) { g.add(meri(...p.meri, paikka.mitat.P)); if (p.vesi) g.children.at(-1).position.y = -.12; } if (!(p.vesi && p.meri) && p.laji !== 'tahdet') { const r = reunat(p.maa.t, p.maa.v, p.laji === 'lumi' ? .55 : p.laji === 'hiekka' ? .2 : 0, paikka.mitat.P); g.add(r); }
  if (!aukio) { const k = teeKasvit(m, id); if (k) { g.add(k); if (!teht.kasvit.kaatuu) m.h.fill(0); } } const L = !aukio && LEHDET[id]; A.lehdet = paikka.lehdet = L ? new Lehdet(L[0] * .55 | 0, L[1], .42, .05, 0, p.iso ? 25 : 17) : null; if (L) g.add(paikka.lehdet.o);
  I.heijastus.visible = !!p.meri; paikka.saa = H.saa(p.q.saa); if (paikka.saa) g.add(paikka.saa);
  for (const e of (!aukio && teht.esteet) || []) paikka.esteet.push(e);
  A.varit = p.q.varit; paikka.ilta = 0; valaistus(0, 1); paikka.moko = mokottaja(); paikka.iloinen = mokottaja(true); g.add(paikka.moko, paikka.iloinen); for (const q of [paikka.moko, paikka.iloinen]) { q.position.set(p.mp[0], p.laji === 'lumi' ? .3 : 0, p.mp[1]); q.rotation.y = Math.PI / 4; }
  const k = TARINAT[paikka.kertoja = aukio ? vaihe(tanaanN()).seur.j.id : id].kuka; paikka.isanta = joukko('n' + k.nimi, k, k.nimi === 'Joulupukki' || k.nimi === 'Lucia' || !['Mummo Aino', 'Mummi Martha', 'Tipu-Tiina', 'Kuujänis'].includes(k.nimi) ? hattu(id) : k.nimi === 'Kuujänis' ? hattu('kuujuhla') : null, 1);
  if (!teht.rata && p.laji !== 'tahdet') paikka.esteet.push([...p.hp, .8], [...p.mp, 1.1]);
  kohtaus.add(g); setTune(paikka.vj.aika, false); koko(); piirraAlku(); teeNapit(); for (const q of [mina, ...pelaajat.values()]) q.arkki = null;
}
const c1 = new T.Color(), YO = TAIVAAT.yö;
function valaistus(dt, heti) { // loppujuhlassa taivas tummuu, jotta ilotulitteet hehkuvat
  const p = paikka, t = p.tai, tahto = W?.ph === 'juhla' ? 1 : 0; p.ilta += (tahto - p.ilta) * (heti ? 1 : Math.min(1, dt * .9)); const k = t === YO ? 0 : p.ilta * .92, s = (u, a, b) => u.set(a).lerp(c1.set(b), k);
  s(TU.yla.value, t.yla, YO.yla); s(TU.ala.value, t.ala, YO.ala); s(TU.pilvi.value, t.pilvi, YO.pilvi); TU.tahti.value = Math.max(t.tahti, k); s(aurinko.color, t.au, YO.au); aurinko.intensity = t.av + (YO.av * .8 - t.av) * k; aurinko.intensity *= 1 - p.ilta * .45; s(taivasvalo.color, t.tv[0], YO.tv[0]); s(taivasvalo.groundColor, t.tv[1], YO.tv[1]); taivasvalo.intensity = t.tv[2] + (1.7 - t.tv[2]) * k; taivasvalo.intensity *= 1 - p.ilta * .4; hehkuVoima.value = Math.max(t.hehku, k); s(savy.value, {[YO.yla]: '#c9ccf6'}[t.yla] || (t === TAIVAAT.ilta ? '#ffe4dc' : '#ffffff'), '#c9ccf6');
  const suu = t.suunta, ax = p.iso ? Math.round(kohde.x / 2) * 2 : 0, az = p.iso ? Math.round(kohde.z / 2) * 2 : 0; aurinko.position.set(ax + suu[0] * 60 + 12, suu[1] * 60, az + suu[2] * 60); aurinko.target.position.set(ax, 0, az); varjoSuunta.value.set(-suu[0] * .75, -suu[2] * .55); TU.kv.value.set(t.kiekko); const iso = p.id === 'kuujuhla'; TU.kiekko.value.set(iso ? .15 : TU.k.value.x * .55, iso ? .52 : .66, 0, t === TAIVAAT.päivä || t === TAIVAAT.kesäyö ? .1 : iso ? .46 : .13);
  const pim = p.aukio ? 0 : teht.pimeys || 0; VU.pimeys.value = pim * (1 - p.ilta); TU.revontuli.value = 0;
  // usva ottaa värinsä taivaanrannasta
  const pv = 1 - VU.pimeys.value * .72, yo = Math.max(t === YO ? 1 : 0, k); ilma.usvaV.value.copy(TU.ala.value).lerp(c1.set('#ffffff'), .3 - yo * .12).convertLinearToSRGB().multiplyScalar(p.laji === 'lumi' ? pv * .92 : pv); ilma.sadeV.value.copy(aurinko.color).convertLinearToSRGB(); ilma.sateet.value = (t === YO ? .1 : p.laji === 'lumi' ? .1 : .16) * (1 - p.ilta * .6) * pv; ilma.usva.value = (p.iso ? p.laji === 'vesi' ? .74 : .62 : .35) * (1 - p.ilta * .45); ilma.kauko.value = (p.iso ? .92 : .7) * (1 - p.ilta * .45); ilma.aika.value = A.aika; const kirkas = {'#3f98f0': .7, '#5a86d8': .85, '#3a3f9c': .9}[t.yla] || 1.05; valotus.value = kirkas + (1.05 - kirkas) * p.ilta; ilma.raja.value = p.laji === 'tahdet' ? 26 : p.mitat.P; if (tahto) ilma.minaK.value.set(p.pp[0] * .4, 0, p.pp[1] * .4); else ilma.minaK.value.set(tila === 'alku' ? p.pp[0] : mina.x, maanY(mina.x, mina.z), tila === 'alku' ? p.pp[1] : mina.z);
}

// --- Pelaajat ---
const pelaajat = new Map(); // muut pelaajat: tunnus -> tila
const mina = {id: 0, x: 0, y: 0, z: 6, vx: 0, vy: 0, vz: 0, r: Math.PI, v: 0, ilma: false, tanssi: 0, lataus: 4, pn: 0, tahtihyppy: 0, isku: 0, jalki: [], p: null};
function poista(id) { pelaajat.delete(id); }
function lisaaPelaaja(id, p) { let q = pelaajat.get(id); if (!q) { q = {id, x: 0, y: 0, z: 6, vx: 0, vz: 0, r: 0, v: 0, lataus: 4, pn: undefined, tahtihyppy: 0, jalki: [], buf: []}; pelaajat.set(id, q); } q.p = siisti(p); q.arkki = null; return q; }

// --- Maailman tila W. Isäntä laskee sen, ja muut saavat sen aina kokonaisena, joten kadonnut viesti tai katkos ei jätä mitään sekaisin. ---
let W = null, tahraa = false, kello0 = 0, seurId = 1, jono = [], varjoLista = [];
const isanta = () => net.mode !== 'guest', oma = () => net.mode === 'guest' ? net.id : 0, tehtS = () => W.s;
const uusiMaailma = (f, y, v) => ({f, y, v, r: 1, ph: 'peli', m: 0, g: 1, tl: 0, ly: 0, s: {}, sc: {}});
const JUHLA_AIKA = 15, TAHTI = .8; // tehtävien kello käy rauhallisesti
const lyhtyT = LYHDYT.map(() => 0); // kuinka kirkkaana kukin valolyhty palaa
// A = kaikki, mitä tehtävä saa käyttää
const muistot = {astuu: new Map(), saako: new Map()}, A = {
  H, I, me: mina, oma, valo, T: 0, aika: 0, oliot: [], oma_: {}, lataus: 0, roihu: 0, puuska: 0, get W() { return W; }, get vaihe() { return paikka.tapa; }, get nyk() { return paikka.id; },
  P: () => { mina.id = oma(); return [mina, ...pelaajat.values()]; }, likainen() { tahraa = true; }, uusiId: () => seurId++,
  uusi(l, x, z, o = {}) { const q = {id: seurId++, l, x, y: 0, z, r: 0, f: 0, ...o}; A.oliot.push(q); return q; }, poista(o) { const i = A.oliot.indexOf(o); if (i >= 0) A.oliot.splice(i, 1); },
  nahdyt() { return isanta() ? A.oliot : A.oliot.flatMap(q => { const s = toista(q); return s ? [{id: q.id, l: q.l, ...s}] : []; }); },
  lahin(P, x, z) { let b = null, d = 1e9; for (const p of P) { const e = hyp(p.x - x, p.z - z); if (e < d) { d = e; b = p; } } return b; },
  astuu(id, k, on) { const q = id + '_' + k, v = muistot.astuu.get(q); if (on) muistot.astuu.set(q, 1); else muistot.astuu.delete(q); return on && !v; },
  saako(k, s, kurkista) { const t = muistot.saako.get(k) || 0; if (A.T < t) return false; if (!kurkista) muistot.saako.set(k, A.T + s); return true; },
  piste(p, n, hiljaa) { if (W.ph !== 'peli') return; if (p) W.sc[p.id] = Math.max(0, pyor((W.sc[p.id] || 0) + n)); W.m = Math.max(0, W.m + n); if (!hiljaa || A.saako('_t', .2)) tahraa = true; if (W.m >= W.g - .001) { W.m = W.g; W.ph = 'juhla'; W.tl = paikka.aukio ? 6 : JUHLA_AIKA; A.oliot = []; tahraa = true; juhlaAlkaa(); } },
  viesti(n, ...a) { jono.push([n, ...a.map(v => num(v) ? pyor(v) : v)]); tapahtuma(n, a); }, laheta(k, d) { if (isanta()) teht.teko?.(tehtS(), mina, A, d); else toHost({t: 'k', d, a: omaPaketti()}); },
  tormaa: (o, s) => tormaa(o, s),
  // Mököttäjä kulkee kohti keskustaa ja sotkee, kunnes tähtihyppy tainnuttaa sen
  moko(o, dt, v) { if (o.py > 0) { o.py -= dt; o.f = 2; o.r += dt * 9; o.x += (o.vx || 0) * dt; o.z += (o.vz || 0) * dt; o.vx *= .96; o.vz *= .96; return false; } o.f = 0; if (!o.t || o.t < A.T || hyp(o.x - o.tx, o.z - o.tz) < 1) { const a = R() * 6.28, r = R() * 14; o.tx = Math.sin(a) * r; o.tz = Math.cos(a) * r; o.t = A.T + 5; } const a = Math.atan2(o.tx - o.x, o.tz - o.z); o.r += kulma(a - o.r) * Math.min(1, dt * 5); o.x += Math.sin(o.r) * v * dt; o.z += Math.cos(o.r) * v * dt; tormaa(o, .9); return true; },
  tainnuta(x, z, r) { for (const o of A.oliot) if (o.tx !== undefined || o.py) { const d = hyp(o.x - x, o.z - z); if (d < r) { o.py = 4; o.vx = (o.x - x) / (d || 1) * 13; o.vz = (o.z - z) / (d || 1) * 13; A.viesti('poks', o.x, 2, o.z, '#ffe04a'); } } },
  // piirtäminen
  malli: (k, id, f) => N.malli((paikka.aukio ? 'aukio' : paikka.id) + k, id, f), maaY: (x, z) => paikka.laji === 'lumi' ? .74 : paikka.laji === 'hiekka' ? .36 : paikka.laji === 'vesi' ? .16 : .07,
  rengas: (id, x, z, r, c, a = .8, y) => N.rengas(id, x, z, r, c, a, y ?? A.maaY(x, z)), kiekko: (id, x, z, r, c, a = .8, y) => N.kiekko(id, x, z, r, c, a, y ?? A.maaY(x, z)), lappu: N.lappu, hehku: N.hehku, sade: N.sade,
  sprite(n, x, z, r, y = 0, v = 0, siemen = 0, tanssi = false, kirkkaus = 1) { const q = spritenArkki(n), my = maanY(x, z); q.j.lisaa(x, my + y, z, r, asentoNyt({v, tanssi, t: A.aika + siemen * .31}), 1, my, kirkkaus); },
  tuli(x, y, z, s) { for (let i = 0; i < 2 + s; i++) if (R() < .55) H.liekki(x, y, z, s); N.hehku(x, y + 1.2 * s, z, '#ff8a2a', 7 * s); N.hehku(x, y + .5 * s, z, '#ffd27a', 4 * s); },
  mokot() { for (const o of A.nahdyt()) if (paikka.id === 'holi' || o.l === 1) { const g = A.malli('moko', o.id, () => {}); if (!g.children.length) { g.add(mokottaja()); } g.position.set(o.x, o.f & 2 ? .8 : Math.abs(Math.sin(A.aika * 8)) * .25, o.z); g.rotation.set(0, o.r, o.f & 2 ? Math.sin(A.aika * 12) * .5 : 0); if (!(o.f & 2)) { const b = A.malli('luuta', o.id, k => { k.b(.14, 2.4, .14, '#8a5a36', 0, 0, 0); k.b(.9, .7, .4, '#e0b85a', 0, -.4, 0, {t: 'olki'}); }); b.position.set(o.x + Math.sin(o.r) * 1.8, .5, o.z + Math.cos(o.r) * 1.8); b.rotation.z = Math.sin(A.aika * 10) * .5; } } },
  varjot: () => varjoLista, vieri: d => { if (W.ph === 'peli' && !tauko()) paikka.maasto.vieri(d); }, taivas(o) { TU.revontuli.value = o.revontuli || 0; }, vihje(s) { vihjeNyt = String(s).slice(0, 90); },
  kerran(k) { if (A.oma_['_' + k]) return false; A.oma_['_' + k] = 1; return true; }, valein(k, s) { const q = A.oma_; if ((q['v_' + k] || 0) > A.aika) return false; q['v_' + k] = A.aika + s; return true; }, savel, aani: (n, v) => sfx[n]?.(v)
};
let vihjeNyt = '';
const maanY = (x, z) => paikka?.maasto ? paikka.maasto.y(x, z) : 0; H.asetaPohja((x, z) => paikka?.iso && paikka.laji !== 'vesi' ? kumpu(x, z) : 0);
const lyhdyt = []; // taivaalle nousevat lyhdyt
const sana = v => typeof v === 'string' && v.length < 16 ? v : '', vari = v => /^#[0-9a-f]{3,6}$/i.test(v) ? v : '#fff';
const TAP = { // kertatapahtumat, jotka näkyvät kaikille
  aani: n => { if (Object.hasOwn(sfx, n)) sfx[n](); }, savel: i => savel(i), teksti: (k, id) => { const s = teht.tekstit && Object.hasOwn(teht.tekstit, k) && teht.tekstit[k]; if (s && (id === undefined || id === oma())) ilmoita(s, 1500); },
  poks: (x, y, z, c) => H.poks(x, y, z, vari(c), 14), konf: (x, y, z) => { H.konfetti(x, y, z, A.varit, 34); salama(x, z, A.varit[0], 1, 8, .5); },
  raketti(i, x, z) { const t = TEHTAVAT.uusivuosi, c = t.varit[i % 6] || '#fff'; sfx.nousu(); I.ammu(t.lajit[i % 6], x, z, 9 + R() * 2, [c, '#fff'], '', 2); paikka.maasto.paina(x, z, 2.2, 0, .3); H.pollahdys(x, .8, z, '#fff', 14); },
  ilotulite: (x, y, z) => { sfx.nousu(); I.ammu(I.satunnainen(), x, z, y, A.varit, '', 1); }, kuoppa: (x, z, r) => { paikka.maasto.paina(x, z, r, 0, .5); H.pollahdys(x, .7, z, '#fff', 26, 7); },
  loikka: (id, vy, vx = 0, vz = 0) => { if (id === oma()) { mina.vy = rajaa(vy, 0, 20); mina.y += .05; mina.ilma = true; if (vx || vz) { mina.vx = vx; mina.vz = vz; mina.lento = .7; } sfx.boing(); } }, tokkaus: (id, vx, vz) => { if (id === oma()) { mina.vx += rajaa(vx, -20, 20); mina.vz += rajaa(vz, -20, 20); } }, tormays: id => { if (id === oma()) { mina.isku = .8; mina.vx = 0; tarina_ravista(.5); sfx.hurt(); } const p = A.P().find(p => p.id === id); if (p) H.poks(p.x, 2, p.z, '#fff', 18); },
  siirra: (id, x, z) => { if (id === oma()) { H.poks(mina.x, 2, mina.z, '#c9a0ff', 16); Object.assign(mina, {x: rajaa(x, -34, 34), z: rajaa(z, -34, 34), y: 0, vx: 0, vz: 0, vy: 0, jalki: []}); H.poks(mina.x, 2, mina.z, '#c9a0ff', 16); } },
  jauhe(x, z, X, Z, v) { const c = TEEMAT.holi.varit[v % 6 | 0] || '#fff'; for (let i = 0; i < 26; i++) { const t = R(); H.hiukka(x + (X - x) * t * .3, 2.4, z + (Z - z) * t * .3, (X - x) * (1.2 + R()) + (R() - .5) * 5, 2 + R() * 4, (Z - z) * (1.2 + R()) + (R() - .5) * 5, c, .4 + R() * .5, .7 + R() * .5, {g: 9, k: .8, kasva: 1.4}); } sfx.swing(); paikka.maasto.varita(X, Z, 2.4, c, .95, .7); },
  kolikot(x, z) { for (let i = 0; i < 60; i++) { const a = R() * 6.3, v = 2 + R() * 6; H.hiukka(x, 1.5, z, Math.sin(a) * v, 7 + R() * 9, Math.cos(a) * v, yksi(['#ffc928', '#ffe98a', '#e09a10']), .26 + R() * .14, 1.9, {g: 16, k: .3}); } salama(x, z, '#ffc928', 2, 12); }, pyorre(x, z) { for (let i = 0; i < 6; i++) paikka.lehdet?.pyorre(x, z, .05, 2); H.konfetti(x, 1, z, A.varit, 30, 6); salama(x, z, '#ff9cc4', 1.2, 9); },
  kuori(x, z, l) { H.konfetti(x, 1.4, z, [TEHTAVAT.paasiainen.VA[l] || '#fff', '#fff', '#ffd21f'], 60, 9); salama(x, z, '#ffd21f', 1.6, 11); paikka.maasto.varita(x, z, 2.2, TEHTAVAT.paasiainen.VA[l] || '#fff', .5, .8); }, loiske(x, z) { paikka.maasto.tippa(x, z, 1.8, -.5); for (let i = 0; i < 16; i++) H.suihku(x, .4, z, (R() - .5) * 5, (R() - .5) * 5, yksi(['#8fe0ff', '#fff', '#5fc4ff'])); sfx.loiske(); },
  paperit(x, z) { for (let i = 0; i < 40; i++) H.hiukka(x + R() - .5, 1, z + R() - .5, (R() - .5) * 9, 6 + R() * 8, (R() - .5) * 9, yksi(['#fff', '#ffe98a', '#dfeaff']), .3 + R() * .25, 2.4, {g: 5, k: 1.2}); paikka.lehdet?.tuuppaa(x, z, 6, 9, 2); }, laiska(x, z, l) { const c = ['#d98a3a', '#6b3a20', '#ffc21a', '#e4283c', '#6fcf4a', '#e0984a'][l] || '#e4283c'; paikka.maasto.varita(x, z, .8, c, .9, .6); H.poks(x, .4, z, c, 10); sfx.tumps(); },
  mehu(x, z, r) { paikka.maasto.varita(x, z, rajaa(r, .5, 4) * 1.15, yksi(['#e4283c', '#d01c28', '#f04a3a']), .95, .8); paikka.maasto.paina(x, z, r * .7, .25, .25); for (let i = 0; i < 26; i++) { const a = R() * 6.3, v = 3 + R() * 7; H.hiukka(x, .5, z, Math.sin(a) * v, 3 + R() * 6, Math.cos(a) * v, yksi(['#e4283c', '#ff5a3a', '#c01c24']), .2 + R() * .35, .9, {g: 16, k: .5}); } sfx.tumps(); tarina_ravista(.18); },
  lyhty(x, z, l, y = 1.5) { const c = (paikka.id === 'venetsia' ? TEHTAVAT.venetsia.VA : ['#ff7a1f', '#ffd21f', '#ff4a5a'])[l] || '#ffb03a'; lyhdyt.push({x, y, z, c, t: 0}); if (lyhdyt.length > 26) lyhdyt.shift(); salama(x, z, c, 1.4, 9); }, haamu(x, z) { H.poks(x, 2, z, '#eef0ff', 24); }, pannarit(x, z) { for (let i = 0; i < 7; i++) H.hiukka(x, 4, z, (R() - .5) * 7, 4 + R() * 3, (R() - .5) * 7, '#e0a04a', .7, 1.3, {g: 14}); },
  ahkera(x, z, l, valmis) { H.poks(x, l === 1 ? 4 : 1.4, z, yksi(A.varit), valmis ? 30 : 9); if (valmis) { sfx.glitter(); salama(x, z, A.varit[0], 1.4, 9); } else sfx.hit(); paikka.lehdet?.tuuppaa(x, z, 3, 7); }, kolikko(id, n) { if (id !== oma()) return; const p = paiva(); if (p.purku < PURKURAJA) { p.purku += 1; kolikoita(1); if (p.purku === PURKURAJA) setTimeout(() => ilmoita('Tämän päivän aukiokolikot kerätty!\nHuomenna lisää.', 3000), 900); } else sfx.coin(); void n; },
  roihu() { A.roihu = 1.6; salama(0, 0, '#ff9a3a', 2.4, 18, 1); for (let i = 0; i < 50; i++) I.kipinoi((R() - .5) * 2, 3, (R() - .5) * 2, (R() - .5) * 9, 6 + R() * 9, (R() - .5) * 9, '#ffb04a', .3, 2 + R(), {g: 1, k: .8, valke: 1}); sfx.boom(); tarina_ravista(.25); }, paukut(x, z) { for (let i = 0; i < 40; i++) I.kipinoi(x, 1, z, (R() - .5) * 14, 2 + R() * 9, (R() - .5) * 14, yksi(['#ff5a3a', '#ffd21f', '#fff']), .34, .7, {viive: R() * .5, valke: 1}); sfx.rasahdus(); sfx.hurt(); },
  lyhty_(i) { const v = paikka.laji === 'vesi', [x, z] = (LYHDYT[i] || LYHDYT[0]).map(q => q * (v ? .72 : 1)); savel(i + 1, .8); H.poks(x, kumpu(x, z) + 3, z, '#ffe6a0', 12); if (W && kaikkiPalaa()) { sfx.win(); ilmoita('Kaikki valolyhdyt palavat.\nTaivas kiittää.', 3200); const p = paiva(); if (!p.lyhdyt) { p.lyhdyt = 1; setTimeout(() => kolikoita(5, 'Valon vaeltaja!'), 3400); } } },
  huuto(id, i) { const p = A.P().find(p => p.id === id); if (!p || !HUUDOT[i]) return; p.huuto = {i, t: A.aika}; huuto(i, p.p.s, id === oma() ? 1 : rajaa(1.1 - hyp(p.x - mina.x, p.z - mina.z) / 30, .12, 1)); }
};
const kaikkiPalaa = () => (W.ly & 63) === 63; let tarina_t = 0; const tarina_ravista = v => { if (!rauha) tarina_t = Math.max(tarina_t, v * .4); };
function tapahtuma(n, a) { try { if (Object.hasOwn(TAP, n)) TAP[n](...a.map(v => num(v) ? v : sana(v))); } catch (e) { if (TESTI) console.error(e); } }

function kierros(uusiksi) { // uuden kierroksen alku kaikilla laitteilla
  A.oma_ = {}; A.roihu = 0; varjoLista = []; muistot.astuu.clear(); muistot.saako.clear(); if (isanta()) { A.T = 0; A.oliot = []; jono = []; W.s = {}; W.ph = 'peli'; if (!uusiksi) W.m = 0; W.g = teht.g(pelaajat.size + 1, W.r); teht.alku(W.s, A); tahraa = true; } if (!uusiksi) paikka?.maasto.puhdas(); if (teht.kasvit) paikka.maasto.h.fill(teht.kasvit.kaatuu ? .6 : 0); const iso = paikka.iso, [x, z] = iso ? paikka.laji === 'vesi' ? [24, 24] : paikka.aukio ? [21, 21] : [29, 29] : teht.liike?.alku || [2, 7]; const ko = tila === 'alku' && paikka.laji !== 'tahdet', kx = iso ? -9 : -3.5; /* juhlaan vaelletaan sumun halki */ if (!uusiksi || teht.rata) Object.assign(mina, {x: ko ? kx : x + R() * 2 - 1, z: ko ? kx : z + R() * 2 - 1, y: 0, vy: 0, vx: 0, vz: 0, r: ko || !iso ? Math.PI / 4 : Math.PI * 1.25}); mina.jalki = []; viimeinen = {ph: 'peli', r: W.r}; hudAvain = '';
}
let viimeinen = {ph: 'peli', r: 1};
function juhlaAlkaa() { // tehtävä valmis: loppujuhla
  viimeinen.ph = 'juhla'; N.tyhjaa(); A.lataus = 0; setTune(paikka.vj.aika, true); sfx.win(); if (paikka.aukio) { ilmoita(paikka.tapa === 'purku' ? 'Kaikki purettu!\nSeuraava siivousvuoro alkaa kohta.' : 'Paikat kunnossa!\nKoristellaan vielä lisää.', 3200); return; }
  window.tilasto?.(`juhla onnistui, ${paikka.vj.nimi}`); sfx.tahti(1); ilmoita(`${paikka.vj.nimi.toUpperCase()}!\nJuhlat alkoivat!`, 3000); setTimeout(() => { if (W?.ph === 'juhla') puhu([TARINAT[paikka.id].loppu], true); }, 3100); const p = paiva(); if (!muisti.leimat[W.f]) { muisti.leimat[W.f] = 1; setTimeout(() => kolikoita(15, 'Leima kalenteriin!'), 7600); } else if (p.juhla < JUHLARAJA) { p.juhla++; setTimeout(() => kolikoita(8, 'Juhlat onnistuivat!'), 7600); } talleta();
}
const tauko = () => net.mode === 'solo' && !!(paneeli || puhe?.este) && tila === 'peli';
function isannoi(dt) {
  if (W.ph === 'juhla') { W.tl -= dt; if (W.tl <= 0) { W.r++; kierros(); ilmoita(paikka.aukio ? 'Uusi vuoro!' : `Kierros ${W.r}\nVielä isommat juhlat!`, 2000); setTune(paikka.vj.aika, false); } return; }
  dt *= TAHTI; A.T += dt; const P = A.P(); const vk = paikka.laji === 'vesi' ? .72 : 1; if (paikka.iso) LYHDYT.forEach(([x, z], i) => { x *= vk; z *= vk; if (!(W.ly >> i & 1) && P.some(p => hyp(p.x - x, p.z - z) < 3.4)) { W.ly |= 1 << i; A.viesti('lyhty_', i); tahraa = true; } }); teht.askel?.(W.s, dt, P, A); if (teht.varjoTieto) varjoLista = A.oliot.map(teht.varjoTieto).filter(Boolean);
}
function tormaa(o, s) { for (const [x, z, r, h = 3] of paikka.esteet) { const dx = o.x - x, dz = o.z - z, d = hyp(dx, dz), m = r + s; if (d < m && (o.y || 0) < h) { const k = m / (d || 1); o.x = x + (dx || .01) * k; o.z = z + dz * k; } } }

// --- Oma liike lasketaan heti tällä laitteella, joten ohjaus ei viivästy huonollakaan yhteydellä ---
const napit = {}, ohja = {x: 0, z: 0}; let puskuri = 0, maalla = 0, tahde = 0, tekoPohjassa = false, tekoAika = 0;
function liiku(dt) {
  const L = (W.ph === 'peli' && teht.liike) || {}, juhlii = W.ph === 'juhla'; let x = ohja.x + (napit.oikea ? 1 : 0) - (napit.vasen ? 1 : 0), z = ohja.z + (napit.alas ? 1 : 0) - (napit.ylos ? 1 : 0); const l = hyp(x, z); if (l > 1) { x /= l; z /= l; } if (paneeli || puhe?.este || mina.isku > 0) x = z = 0;
  const X = (x + z) * Math.SQRT1_2, Z = (z - x) * Math.SQRT1_2, v = Math.min(1, hyp(x, z)), nop = L.nopeus || 9, k = 1 - Math.exp(-dt * (mina.lento > 0 ? 1 : L.lento ? 5 : mina.ilma ? 5 : 12)); mina.lento = Math.max(0, (mina.lento || 0) - dt);
  mina.vx += (X * nop - mina.vx) * k; mina.vz += (Z * nop - mina.vz) * k; if (v > .1) { mina.r += kulma(Math.atan2(X, Z) - mina.r) * Math.min(1, dt * 13); mina.tanssi = 0; } mina.v = Math.min(1, hyp(mina.vx, mina.vz) / nop);
  if (!juhlii && teht.oma) teht.oma(mina, dt, A, W.s); else if (mina.isku > 0) mina.isku -= dt;
  puskuri -= dt; maalla -= dt; if (L.lento) { mina.y += (L.lento + Math.sin(A.aika * 2) * .3 + (mina.nousu || 0) - mina.y) * Math.min(1, dt * 4); mina.nousu = Math.max(0, (mina.nousu || 0) - dt * 3); mina.vy = 0; mina.ilma = false; mina.x += mina.vx * dt; mina.z += mina.vz * dt; } else {
    if (puskuri > 0 && maalla > 0) { mina.vy = L.hyppy || 10.4; puskuri = maalla = 0; mina.tanssi = 0; sfx.jump(); }
    mina.vy -= (L.paino || 25) * dt; mina.x += mina.vx * dt; mina.z += mina.vz * dt; const vanha = mina.y; mina.y += mina.vy * dt; const maa = juhlii || !teht.lattia ? 0 : teht.lattia(mina.x, mina.z, vanha, A, W.s); if (mina.y <= maa && mina.vy <= 0 && vanha >= maa - .75) { const putosi = mina.ilma && mina.vy < -3; mina.y = maa; mina.vy = 0; mina.ilma = false; maalla = .1; if (putosi) { if (paikka.maasto.korko) { paikka.maasto.paina(mina.x, mina.z, 1.15, .02, .3); if (paikka.laji === 'lumi') H.pollahdys(mina.x, maanY(mina.x, mina.z) + .5, mina.z, '#fff', 9, 3.5); } if (!juhlii && teht.osui?.(mina, A, maa)) maalla = 0; } } else mina.ilma = mina.y > maa + .05; if (juhlii && mina.y < -1) mina.y = 0;
  }
  if (!teht.rata || juhlii) { tormaa(mina, .7); const ra = paikka.mitat.R; if (!sisalla(mina.x, mina.z, ra)) { const q = ((mina.x / ra) ** 4 + (mina.z / ra) ** 4) ** .25; mina.x /= q; mina.z /= q; } }
  const kaveri = [...pelaajat.values()].some(p => hyp(p.x - mina.x, p.z - mina.z) < 4.5); if (mina.lataus < 4) { tahde += dt * (mina.ilma ? .4 : .85) * (teht.nopeaLataus || 1) * (kaveri ? 2 : 1); if (tahde >= 1) { tahde = 0; mina.lataus++; } } // kaverin vieressä tähtihypyt latautuvat tuplasti
  if (tekoPohjassa && W.ph === 'peli') { if (teht.lataa) A.lataus = Math.min(1, A.lataus + dt * .85); else if (teht.pito && (tekoAika += dt) > teht.pito) { tekoAika = 0; A.laheta('t', 0); } }
}
function tahtihyppaa() { if (tila !== 'peli' || paneeli) return; if (mina.lataus < 1) { sfx.no(); return; } mina.lataus--; mina.pn++; mina.tanssi = 0; if (teht.liike?.lento && W.ph === 'peli') mina.nousu = 3; else { mina.vy = mina.ilma ? Math.max(mina.vy, 0) * .3 + 10.6 : 12.4; if (teht.liike?.paino < 12) mina.vy *= .72; mina.y += .02; mina.ilma = true; maalla = 0; } puhallus(mina, 1); if (isanta() && W.ph === 'peli') teht.tahtihyppy?.(W.s, mina, A); }
function puhallus(q, vol) { q.tahtihyppy = 1; const gy = maanY(q.x, q.z), v = TAHTIVARIT[q.p?.f] || TAHTIVARIT.perus; H.tahdet(q.x, q.y + gy + 1.8, q.z, v); salama(q.x, q.z, v[0], .8, 7, .5); sfx.tahti(vol); const m = paikka.maasto; if (q.y < 3) { if (paikka.laji === 'lumi' || paikka.laji === 'hiekka') { m.paina(q.x, q.z, 2.5, .02, .5); H.pollahdys(q.x, gy + .3, q.z, paikka.laji === 'lumi' ? '#fff' : paikka.maa.v[0], 26, 8); } else m.tippa(q.x, q.z, 3, -.6); paikka.lehdet?.tuuppaa(q.x, q.z, 6.5, 14, 1.5); } }
const tanssi = () => { if (tila === 'peli' && !mina.ilma && !paneeli) mina.tanssi = mina.tanssi ? 0 : 1; };
function tekoAlas() { if (tila !== 'peli' || paneeli || W.ph !== 'peli' || !teht.toiminto) return tanssi(); tekoPohjassa = true; tekoAika = 0; if (teht.lataa) { A.lataus = .08; return; } if (paikka.aukio && isannanLuona()) { irti(); avaaOppi(paikka.kertoja); return; } mina.tanssi = 0; A.laheta('t', teht.tekoTieto ? teht.tekoTieto(A, W.s) : 0); }
function tekoYlos() { if (!tekoPohjassa) return; tekoPohjassa = false; if (teht.lataa && A.lataus > 0) { A.laheta('t', pyor(A.lataus)); A.lataus = 0; } }

// --- Juttelu äänillä: napautus on oma tervehdys, pohjassa pitämällä aukeavat kaikki ---
const HUUDOT = [['Hei!', '♪'], ['Tänne!', '!'], ['Vau!', '★'], ['Kiitos', '♥'], ['Apua!', '?'], ['Hihi', '☺']]; let huutoT = 0;
function huuda(i) { if (nyt() - huutoT < 350) return; huutoT = nyt(); $('huudot').hidden = true; if (isanta()) A.viesti('huuto', 0, i); else { toHost({t: 'h', i}); tapahtuma('huuto', [oma(), i]); } }

// --- Nopea kaista: sijainnit 20 kertaa sekunnissa. Jokaisessa on lähettäjän oma kello, ja muut toistavat liikkeen
// pienellä puskurilla (viive kasvaa vain, jos yhteys pätkii). Näin liike on tasaista eikä myöhässä tullut paketti nykäise. ---
let lahetys = 0, wAika = 0;
const lippu = q => (q.ilma ? 1 : 0) | (q.tanssi ? 2 : 0) | (q.isku > 0 ? 4 : 0) | q.lataus << 3;
const omaPaketti = () => [oma(), Math.round(nyt()), pyor(mina.x), pyor(mina.y), pyor(mina.z), pyor(mina.r % 6.2832), lippu(mina), mina.pn, pyor(Math.min(1, mina.v))];
function vastaan(q, a) { // a = [tunnus, kello, x, y, z, suunta, liput, tähtihyppyjen määrä, vauhti]
  if (!Array.isArray(a) || a.length < 9 || !a.every(num)) return false; const T0 = a[1], d = nyt() - T0; if (q.viimeT !== undefined && T0 <= q.viimeT) return false; q.viimeT = T0;
  if (q.ero === undefined || Math.abs(d - q.ero) > 1500) { q.ero = d; q.buf = []; q.rapina = 20; } q.ero = d < q.ero ? d : q.ero + (d - q.ero) * .004; q.rapina += (d - q.ero - q.rapina) * .06;
  q.buf.push({T: T0, x: rajaa(a[2], -56, 56), y: rajaa(a[3], -9, 30), z: rajaa(a[4], -56, 56), r: a[5], f: a[6] | 0, v: rajaa(a[8], 0, 1)}); if (q.buf.length > 30) q.buf.shift();
  const uusi = q.pn !== undefined && a[7] > q.pn; q.pn = a[7]; q.raaka = a; return uusi;
}
function saapui(q, a) { if (!vastaan(q, a)) return; const s = q.buf.at(-1); puhallus({...q, x: s.x, y: s.y, z: s.z, r: s.r}, .5); q.tahtihyppy = 1; if (isanta() && W.ph === 'peli') teht.tahtihyppy?.(W.s, {...q, ...s, id: q.id}, A); }
function toista(q) { const b = q.buf; if (!b?.length) return null; const t = nyt() - q.ero - rajaa(60 + q.rapina * 2.2, 70, 260); while (b.length > 2 && b[1].T <= t) b.shift(); const p = b[0], n = b[1]; if (!n) return p; const k = rajaa((t - p.T) / (n.T - p.T), 0, 1.6); if (hyp(n.x - p.x, n.z - p.z) > 9) return n; return {x: p.x + (n.x - p.x) * k, y: p.y + (n.y - p.y) * k, z: p.z + (n.z - p.z) * k, r: p.r + kulma(n.r - p.r) * Math.min(1, k), f: k > .5 ? n.f : p.f, v: n.v}; }
function verkkoon(dt) {
  if (net.mode === 'solo') { jono = []; tahraa = false; return; } if (net.mode === 'host') { wAika += dt; if (jono.length) { broadcast({t: 'e', e: jono}); jono = []; } if (tahraa && wAika > .1) { wAika = 0; tahraa = false; laheta(); } }
  lahetys += dt; if (lahetys < .05) return; lahetys = Math.min(.05, lahetys - .05);
  if (net.mode === 'guest') { toHostFast({t: 'p', a: omaPaketti()}); return; }
  const P = [omaPaketti()]; for (const q of pelaajat.values()) if (q.raaka) P.push([q.id, ...q.raaka.slice(1)]);
  const m = {t: 's', T: Math.round(nyt()), k: pyor(A.T), p: P, o: A.oliot.slice(0, 60).map(q => [q.id, pyor(q.x), pyor(q.y), pyor(q.z), pyor(q.r), q.f | 0, q.l])}; if (varjoLista.length) m.v = varjoLista; for (const id of pelaajat.keys()) toPlayerFast(id, m);
}
const laheta = () => broadcast({t: 'w', w: W}), nimet = () => [[0, profiili()], ...[...pelaajat].map(([id, q]) => [id, q.p])];
const palaajat = new Map(); // tuttu laite -> pisteet, jos yhteys katkeaa hetkeksi
net.on = {
  joined(id, m, kuka) { const vanha = kuka && palaajat.get(kuka); const q = lisaaPelaaja(id, m.p); q.kuka = kuka; if (vanha) W.sc[id] = vanha; toPlayer(id, {t: 'welcome', v: m.v, id, w: W, pl: nimet()}); broadcast({t: 'pl', pl: nimet()}, id); tahraa = true; ilmoita(q.p.n ? `${q.p.n} tuli juhliin!` : 'Joku tuli mukaan!', 1400); sfx.flag(); huone(); },
  left(id) { const q = pelaajat.get(id); if (!q) return; if (q.kuka) palaajat.set(q.kuka, W.sc[id] || 0); delete W.sc[id]; poista(id); broadcast({t: 'pl', pl: nimet()}); tahraa = true; if (q.p.n) ilmoita(`${q.p.n} lähti juhlista.`, 1600); huone(); },
  fromPlayer(id, m) { const q = pelaajat.get(id); if (!q) return; if (m.t === 'p') saapui(q, m.a); else if (m.t === 'k') { saapui(q, m.a); const s = q.buf.at(-1); if (s && W.ph === 'peli') teht.teko?.(W.s, {...q, x: s.x, y: s.y, z: s.z, r: s.r, id}, A, num(m.d) ? m.d : 0); } else if (m.t === 'h' && HUUDOT[m.i]) { if (A.aika - (q.huutoT ?? -9) > .3) { q.huutoT = A.aika; A.viesti('huuto', id, m.i | 0); } } else if (m.t === 'look') { lisaaPelaaja(id, m.p); broadcast({t: 'pl', pl: nimet()}); huone(); } },
  fromHost(m) { if (m.t === 's') lukee(m); else if (m.t === 'w') uusiTila(m.w); else if (m.t === 'pl') nimilista(m.pl); else if (m.t === 'e' && Array.isArray(m.e)) { for (const e of m.e.slice(0, 60)) if (Array.isArray(e) && !(e[0] === 'huuto' && e[1] === net.id)) tapahtuma(sana(e[0]), e.slice(1)); } else if (m.t === 'uni') { uni = !!m.on; if (uni) ilmoita('Isännän peli on taustalla.\nOdotetaan hetki…', 4000); } },
  lost(koodi, suljettu) { if (suljettu) { yksin('Isäntä lopetti juhlat.\nJatkat yksin.'); return; } palaa(koodi); }
};
let uni = false, palaan = 0, omaId = 0;
// Isännän laite voi olla kenen vain, joten tilasta kelpuutetaan vain numerot ja lyhyet numerosarjat.
const puhdas = (v, s = 0) => s > 5 ? null : num(v) ? v : typeof v === 'boolean' ? v : typeof v === 'string' ? (/^[\d.]{0,400}$/.test(v) ? v : '') : Array.isArray(v) ? v.slice(0, 80).map(q => puhdas(q, s + 1)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).slice(0, 40).filter(([k]) => /^\w{1,8}$/.test(k) && k !== '__proto__').map(([k, q]) => [k, puhdas(q, s + 1)])) : null;
function lukee(m) { if (!Array.isArray(m.p) || !Array.isArray(m.o)) return; for (const a of m.p) if (Array.isArray(a) && a[0] !== net.id) { const q = pelaajat.get(a[0]); if (q) saapui(q, a); } if (num(m.k)) kello0 = m.k; varjoLista = Array.isArray(m.v) ? m.v.filter(a => Array.isArray(a) && a.every(num)) : [];
  for (const a of m.o) if (Array.isArray(a) && a.length > 6 && a.every(num)) { let q = A.oliot.find(o => o.id === a[0]); if (!q) A.oliot.push(q = {id: a[0], buf: [], pn: 0}); q.l = a[6]; vastaan(q, [a[0], m.T, a[1], a[2], a[3], a[4], a[5], 0, 0]); } const elossa = new Set(m.o.map(a => a[0])); A.oliot = A.oliot.filter(q => elossa.has(q.id)); }
function nimilista(l) { if (!Array.isArray(l)) return; const on = new Set(); for (const e of l.slice(0, PELAAJIA)) if (Array.isArray(e) && num(e[0]) && e[0] !== net.id) { on.add(e[0]); const q = pelaajat.get(e[0]), p = siisti(e[1]); if (!q || JSON.stringify(q.p) !== JSON.stringify(p)) lisaaPelaaja(e[0], p); } for (const id of [...pelaajat.keys()]) if (!on.has(id)) poista(id); huone(); hud(); }
function uusiTila(w) { if (!w || !juhla(w.f) || !['juhla', 'purku', 'valmistelu'].includes(w.v) || !w.s || !num(w.m) || !num(w.g)) return; const {f, v} = w, ph = w.ph === 'juhla' ? 'juhla' : 'peli'; w = {...puhdas(w), f, v, ph}; w.sc ||= {}; const uusi = !paikka || paikka.id !== w.f || paikka.tapa !== w.v, vanha = viimeinen; W = w; if (uusi) { vaihda(w.f, w.y, w.v); kierros(); if (tila === 'peli') alkutarina(); } else if (w.ph === 'peli' && (vanha.r !== w.r || vanha.ph !== 'peli')) { kierros(); if (!paikka.aukio) ilmoita(`Kierros ${w.r}\nVielä isommat juhlat!`, 2000); setTune(paikka.vj.aika, false); } else if (w.ph === 'juhla' && vanha.ph !== 'juhla') { A.oliot = []; juhlaAlkaa(); } viimeinen = {ph: w.ph, r: w.r}; hud(); }
function sisaan(m) { for (const id of [...pelaajat.keys()]) poista(id); A.oliot = []; uni = false; viimeinen = {ph: m.w?.ph, r: m.w?.r}; nimilista(m.pl); uusiTila(m.w); A.oma_ = {}; huone(); }
function yksin(teksti) { for (const id of [...pelaajat.keys()]) poista(id); W.sc = {0: W.sc[omaId] || 0}; omaId = 0; const m = W.m, ph = W.ph; if (ph === 'peli') { const paikalla = {x: mina.x, y: mina.y, z: mina.z}; kierros(true); W.m = Math.min(m, W.g * .95); if (!teht.rata) Object.assign(mina, paikalla); } else W.tl = 3; huone(); if (teksti) ilmoita(teksti, 2600); }
async function palaa(koodi) { // yhteys katkesi: yritetään itsestään uudelleen noin minuutin ajan
  const n = ++palaan; ilmoita('Yhteys katkesi.\nYhdistetään uudelleen…', 60000); for (let i = 0; i < 9; i++) { await new Promise(r => setTimeout(r, i ? 2500 + i * 700 : 700)); if (n !== palaan) return; try { const m = await join(koodi, profiili()); if (n !== palaan) return; omaId = net.id; sisaan(m); ilmoita('Takaisin juhlissa!', 1500); return; } catch { /* seuraava yritys */ } }
  if (n === palaan) yksin('Yhteys ei palannut.\nJatkat yksin.');
}
function irrota() { palaan++; if (net.mode !== 'solo') { const v = net.mode === 'guest'; leave(); if (v) yksin(''); else for (const id of [...pelaajat.keys()]) poista(id); } huone(); }

// --- Ohjaus ---
const NAPPAIMET = {ArrowUp: 'ylos', KeyW: 'ylos', ArrowDown: 'alas', KeyS: 'alas', ArrowLeft: 'vasen', KeyA: 'vasen', ArrowRight: 'oikea', KeyD: 'oikea', Space: 'hyppy', KeyF: 'tahtihyppy', KeyE: 'teko', Enter: 'teko'};
const irti = () => { for (const k in napit) napit[k] = false; tekoYlos(); ohja.x = ohja.z = 0; sormet.clear(); const i = $('tatti').firstChild; i.style.transform = ''; $('tatti').style.left = $('tatti').style.top = $('tatti').style.bottom = ''; };
const teko = k => { if (puhe?.este && k !== 'tahtihyppy') { seuraavaRivi(); return; } if (k === 'hyppy') { if (mina.ilma && maalla <= 0 && !teht.liike?.lento) tahtihyppaa(); else puskuri = .14; } if (k === 'tahtihyppy') tahtihyppaa(); if (k === 'teko') tekoAlas(); };
addEventListener('keydown', e => { unlock(); if (e.target.matches?.('input')) return; if (e.key === 'Escape') { if (paneeli) sulje(); else if (tila === 'peli') avaaValikko(); return; } if (tila !== 'peli' || paneeli) return; if (e.code === 'KeyK') return avaaKalenteri(); if (/^Digit[1-6]$/.test(e.code)) return huuda(+e.code.slice(5) - 1); if (e.code === 'KeyQ') return huuda(0); const k = NAPPAIMET[e.code]; if (!k || e.ctrlKey || e.metaKey) return; if (k === 'teko' && e.code === 'Enter' && document.activeElement?.matches('button')) return; e.preventDefault(); document.activeElement?.blur?.(); if (!napit[k]) { napit[k] = true; if (!e.repeat) teko(k); } });
addEventListener('keyup', e => { const k = NAPPAIMET[e.code]; if (k) { napit[k] = false; if (k === 'teko') tekoYlos(); } });
addEventListener('blur', irti); for (const t of ['pointerdown', 'pointerup', 'touchend']) addEventListener(t, unlock, {passive: true});
const sormet = new Map(); // vasen puoli ohjaa, kaksi sormea tai rulla zoomaa
kangas.addEventListener('pointerdown', e => { if (tila !== 'peli') return; $('huudot').hidden = true; try { kangas.setPointerCapture(e.pointerId); } catch { /* ei haittaa */ } const ohjaa = e.pointerType !== 'mouse' && e.clientX < innerWidth * .55 && ![...sormet.values()].some(s => s.ohjaa); sormet.set(e.pointerId, {ohjaa, x: e.clientX, y: e.clientY}); if (ohjaa) { const t = $('tatti'), r = 60; t.style.left = `${rajaa(e.clientX - r, 4, innerWidth)}px`; t.style.top = `${rajaa(e.clientY - r, 4, innerHeight - 124)}px`; t.style.bottom = 'auto'; } });
kangas.addEventListener('pointermove', e => { const s = sormet.get(e.pointerId); if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (s.ohjaa) { const l = hyp(dx, dy), k = l > 50 ? 50 / l : 1; ohja.x = Math.abs(dx) < 6 ? 0 : dx * k / 50; ohja.z = Math.abs(dy) < 6 ? 0 : dy * k / 50; $('tatti').firstChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; } else if (e.pointerType !== 'mouse') { omaZoom = rajaa(omaZoom + dy * .003, .72, 1.5); s.x = e.clientX; s.y = e.clientY; } });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) kangas.addEventListener(t, e => { const s = sormet.get(e.pointerId); sormet.delete(e.pointerId); if (s?.ohjaa) { ohja.x = ohja.z = 0; const q = $('tatti'); q.firstChild.style.transform = q.style.left = q.style.top = q.style.bottom = ''; } });
let omaZoom = 1; kangas.addEventListener('wheel', e => { omaZoom = rajaa(omaZoom + Math.sign(e.deltaY) * .06, .72, 1.5); }, {passive: true});
for (const b of document.querySelectorAll('#ohjain button[data-n]')) { b.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); try { b.setPointerCapture(e.pointerId); } catch { /* ei haittaa */ } teko(b.dataset.n); }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { if (b.dataset.n === 'teko') tekoYlos(); }); }
{ const b = $('aani'); let t = 0; b.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); if (!$('huudot').hidden) { $('huudot').hidden = true; t = -1; return; } t = setTimeout(() => { $('huudot').hidden = false; t = 0; }, 320); }); for (const q of ['pointerup', 'pointercancel']) b.addEventListener(q, () => { if (t > 0) { clearTimeout(t); huuda(0); } t = 0; }); }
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
document.addEventListener('visibilitychange', () => {
  irti(); sleep(document.hidden); valvo(); edellinen = nyt();
  if (!document.hidden && tila === 'peli') paivanVaihto();
  if (net.mode === 'host') broadcast({t: 'uni', on: document.hidden});
  if (!document.hidden && tila === 'alku' && !paneeli && Date.now() - syntyi > 6e5 && navigator.onLine) location.reload();
});
// Taustalla selain ei piirrä, mutta koodijuhlien isäntä pitää maailman käynnissä muille.
setInterval(() => { if (document.hidden && net.mode === 'host' && tila === 'peli') { for (let i = 0; i < 10; i++) isannoi(.1); lahetys = 1; verkkoon(1); } }, 1000);

// --- Valikot ---
let tila = 'alku', paneeli = null, puhe = null;
const el = (tag, o = {}, ...l) => { const e = Object.assign(document.createElement(tag), o); e.append(...l); return e; };
function avaa(nimi, otsikko, ...l) { const y = paneeli === nimi ? $('pSisus').scrollTop : 0; paneeli = nimi; irti(); $('pOtsikko').textContent = otsikko; $('pSisus').replaceChildren(...l); $('verho').hidden = false; $('pSisus').scrollTop = y; }
function sulje() { paneeli = null; $('verho').hidden = true; edellinen = nyt(); }
$('pSulje').onclick = sulje; $('verho').onclick = e => { if (e.target === $('verho')) sulje(); };
let ilmAjastin; function ilmoita(t, ms = 1500) { const i = $('ilmoitus'); i.textContent = t; i.classList.add('on'); clearTimeout(ilmAjastin); ilmAjastin = setTimeout(() => i.classList.remove('on'), ms); }

// --- Tarina: juhlan isäntähahmo kertoo ---
function puhu(rivit, lyhyt) { const k = TARINAT[paikka.kertoja].kuka; puhe = {rivit, i: 0, este: !lyhyt && net.mode === 'solo', t: aikaNyt()}; $('pNimi').textContent = k.nimi; try { $('pKuva').replaceChildren(muotokuva(piirturi, paikka.isanta.a)); } catch { $('pKuva').replaceChildren(); } $('puhe').hidden = false; document.body.classList.toggle('puhuu', puhe.este); piirraPuhe(); }
const aikaNyt = () => nyt() / 1000;
function piirraPuhe() { $('pTeksti').textContent = puhe.rivit[puhe.i]; puhe.t = aikaNyt(); sfx.pling?.(); }
function seuraavaRivi() { if (!puhe || aikaNyt() - puhe.t < .25) return; if (++puhe.i >= puhe.rivit.length) lopetaPuhe(); else piirraPuhe(); }
function lopetaPuhe() { puhe = null; $('puhe').hidden = true; document.body.classList.remove('puhuu'); }
$('puhe').onclick = seuraavaRivi;
function alkutarina() {
  if (!paikka.aukio) { const t = TARINAT[paikka.id]; puhu([...t.alku, t.ohje]); return; }
  const v = vaihe(tanaanN()), s = v.seur, purku_ = paikka.tapa === 'purku'; puhu([purku_ ? `${v.ed.j.nimi} on juhlittu. Autatko siivoamaan koristeet pois?` : `${s.j.nimi} on jo ihan kohta! Autatko laittamaan paikat kuntoon?`, `Joka koristeesta saa kolikon. Kysy minulta myös, mitä ${s.j.nimi} tarkoittaa!`]);
}
const isannanLuona = () => paikka.laji !== 'tahdet' && !teht.rata && hyp(mina.x - paikka.hp[0], mina.z - paikka.hp[1]) < 3.6;

// --- Kalenteri ---
const tanaanN = () => (TESTI && globalThis.JUHLA_PAIVA) || tanaan(), seuraava = id => { const n = tanaanN(), y = ymd(n).y; return [...vuosi(y - 1), ...vuosi(y), ...vuosi(y + 1), ...vuosi(y + 2)].find(o => o.j.id === id && o.l + JALKEEN >= n); };
const juhlaVuosi = o => o.j.id === 'uusivuosi' ? ymd(o.a).y + 1 : ymd(o.a).y, avautuu = o => { const p = ymd(o.a - ENNEN); return `${p.d}.${p.m}.`; }, sulkeutuu = o => { const p = ymd(o.l + JALKEEN); return `${p.d}.${p.m}.`; };
function piirraKalenteriNappi() { const n = tanaanN(), o = avoimet(n)[0] || vaihe(n).seur; $('kPaiva').textContent = ymd(n).d; $('kTeksti').textContent = `${o.j.nimi}: ${auki(o, n) ? 'auki nyt!' : koska(o, n).toLowerCase()}`; $('kolikot').textContent = muisti.kolikot; }
let kk = null; // selattava kuukausi [vuosi, kuukausi]
const tilateksti = (o, n) => auki(o, n) ? `Auki ${sulkeutuu(o)} asti` : o.l < n ? 'Juhlittu' : `Avautuu ${avautuu(o)}`;
function avaaKalenteri() {
  const n = tanaanN(), o = avoimet(n)[0] || vaihe(n).seur, t = ymd(n); kk ||= [t.y, t.m]; const [Y, M] = kk, eka = dn(Y, M, 1), pituus = dn(M === 12 ? Y + 1 : Y, M === 12 ? 1 : M + 1, 1) - eka, kaikkiJ = [...vuosi(Y - 1), ...vuosi(Y)], kuun = kaikkiJ.filter(q => q.a < eka + pituus && q.l >= eka), selaa = s => () => { const k = Y * 12 + M - 1 + s; kk = [Math.floor(k / 12), k % 12 + 1]; avaaKalenteri(); };
  const ruudut = ['ma', 'ti', 'ke', 'to', 'pe', 'la', 'su'].map(d => el('span', {className: 'wd', textContent: d})); for (let i = (ymd(eka).wd + 6) % 7; i > 0; i--) ruudut.push(el('span', {className: 'ei'}));
  for (let d = 0; d < pituus; d++) { const q = kuun.filter(u => u.a <= eka + d && u.l >= eka + d).at(-1), nytkin = eka + d === n ? ' nyt' : ''; if (q) { const b = el('button', {className: q.j.aika + nytkin, textContent: d + 1, onclick: () => avaaJuhla(q)}); b.setAttribute('aria-label', `${d + 1}.${M}. ${q.j.nimi}`); ruudut.push(b); } else ruudut.push(el('span', {className: nytkin, textContent: d + 1})); }
  avaa('kalenteri', 'KALENTERI',
    el('div', {className: `lahin ${o.j.aika}`}, el('span', {textContent: 'Lähin juhla'}), el('h3', {textContent: o.j.nimi}), el('b', {textContent: `${koska(o, n)} ${paivina(o.a, o.l)}`}), el('span', {textContent: `${tilateksti(o, n)} · ${VUODENAJAT[o.j.aika]} · ${o.j.maa}`}), el('button', {className: 'kelt', textContent: 'KATSO JUHLA', onclick: () => avaaJuhla(o)})),
    el('div', {className: 'ajat'}, ...Object.keys(VUODENAJAT).map(a => [a, lahinAika(a, n)]).sort((p, q) => p[1].a - q[1].a).map(([a, q], i) => el('button', {className: a, onclick: () => avaaJuhla(q)}, el('b', {textContent: VUODENAJAT[a]}), el('span', {textContent: q.j.nimi}), el('span', {textContent: koska(q, n)}), ...(i ? [] : [el('em', {textContent: 'Lähimpänä'})])))),
    el('div', {className: 'kk'}, el('header', {}, el('button', {textContent: '‹', ariaLabel: 'Edellinen kuukausi', onclick: selaa(-1)}), el('h3', {textContent: `${KUUT[M - 1]} ${Y}`}), el('button', {textContent: '›', ariaLabel: 'Seuraava kuukausi', onclick: selaa(1)})), el('div', {className: 'ruudut'}, ...ruudut)),
    el('div', {className: 'lista'}, ...(kuun.length ? kuun.map(q => el('button', {className: q.j.aika, onclick: () => avaaJuhla(q)}, el('i'), el('span', {}, el('b', {textContent: q.j.nimi}), `${paivina(q.a, q.l)} · ${tilateksti(q, n)}`), ...(muisti.leimat[q.j.id] ? [el('em', {textContent: 'JUHLITTU'})] : []))) : [el('p', {textContent: 'Tässä kuussa ei ole juhlia kalenterissa.'})])),
    el('p', {textContent: `Leimoja ${Object.keys(muisti.leimat).filter(juhla).length}/${JUHLAT.length}. Juhla aukeaa ${ENNEN} päivää etukäteen ja on auki vielä ${JALKEEN} päivää sen jälkeen.`}));
}
function avaaJuhla(o) {
  const n = tanaanN(), saa = isanta(), on = auki(o, n) || TESTI, taalla = !paikka.aukio && paikka.id === o.j.id && W.y === juhlaVuosi(o);
  avaa('juhla', o.j.nimi.toUpperCase(), el('div', {className: `lahin ${o.j.aika}`}, el('b', {textContent: paivina(o.a, o.l)}), el('span', {textContent: `${koska(o, n)} · ${tilateksti(o, n)}`}), el('span', {textContent: `${VUODENAJAT[o.j.aika]} · ${o.j.maa}`})), el('p', {textContent: o.j.tieto}), ...(on ? [el('p', {textContent: TARINAT[o.j.id].ohje})] : []),
    el('button', {className: 'iso kelt', disabled: !on || (!saa && !taalla), textContent: !on ? (o.l < n ? 'NÄHDÄÄN ENSI KERRALLA' : `AVAUTUU ${avautuu(o)}`) : taalla ? 'JUHLIMAAN!' : !saa ? 'ISÄNTÄ VALITSEE JUHLAN' : auki(o, n) ? 'JUHLI TÄTÄ NYT' : 'KOKEILE (TESTIVERSIO)', onclick() { sulje(); siirry(o.j.id, juhlaVuosi(o), 'juhla', !taalla); }}), el('button', {className: 'iso sini', textContent: 'OPI JUHLASTA', onclick: () => avaaOppi(o.j.id)}), el('button', {textContent: 'Takaisin kalenteriin', onclick: avaaKalenteri}));
}
function siirry(f, y, v, uusi = true) { if (uusi) aloitaMaailma(f, y, v); if (tila === 'alku') aloita(); else if (uusi) alkutarina(); }
function aloitaMaailma(f, y, v) { const sc = net.mode === 'host' ? Object.fromEntries(Object.keys(W?.sc || {}).map(k => [k, 0])) : {}; lopetaPuhe(); W = uusiMaailma(f, y, v); W.sc = sc; vaihda(f, y, v); kierros(); if (net.mode === 'host') laheta(); }
const kotimaailma = () => { const q = vaihe(tanaanN()); return [q.o.j.id, juhlaVuosi(q.o), q.v]; };
function paivanVaihto() { // keskiyöllä tai pitkän tauon jälkeen: juhla voi olla jo ohi tai uusi auennut
  piirraKalenteriNappi(); if (!W || TESTI || net.mode === 'guest') return; const n = tanaanN(), k = kotimaailma(); if (W.v === 'juhla' ? avoimet(n).some(o => o.j.id === W.f && juhlaVuosi(o) === W.y) : k[0] === W.f && k[2] === W.v) return;
  if (tila === 'peli') { siirry(...k); ilmoita('Kalenteri kääntyi!\nUusi paikka odottaa.', 2600); } else aloitaMaailma(...k);
}

// --- Seuraavan juhlan oppiminen: kolme asiaa ja kolme kysymystä ---
const OPISTA = 5;
function avaaOppi(id, i = 0) {
  const [asiat, kys] = TIEDOT[id], j = juhla(id), o = seuraava(id), palkka = opistaSaa(id, o); if (i < 3) { avaa('oppi', j.nimi.toUpperCase(), el('div', {className: `lahin ${j.aika}`}, el('span', {textContent: `${i + 1}/3 · ${koska(o, tanaanN())}`}), el('p', {className: 'asia', textContent: asiat[i]})), el('button', {className: 'iso kelt', textContent: i < 2 ? 'SEURAAVA' : 'KYSYMYKSIIN!', onclick: () => avaaOppi(id, i + 1)}), el('p', {textContent: palkka ? `Kuuntele tarkkaan. Joka oikeasta vastauksesta saa ${OPISTA} kolikkoa.` : 'Tästä juhlasta olet jo saanut kolikot, tai se ei ole vielä vuorossa. Kysymyksiin saa silti vastata.'})); return; }
  const q = kys[i - 3]; if (!q) { avaa('oppi', 'HIENOA!', el('p', {className: 'asia', textContent: `Nyt tiedät, mistä juhlassa ${j.nimi} on kyse.`}), el('button', {className: 'iso kelt', textContent: 'VALMIS', onclick: sulje})); if (palkka) { muisti.opit[id] = juhlaVuosi(o); talleta(); } sfx.win(); return; }
  let eka = true; const napit_ = [1, 2, 3].map(k => [q[k], k === 1]).sort(() => R() - .5).map(([s, oikein]) => { const b = el('button', {className: 'iso vast', textContent: s, onclick() { if (b.disabled) return; if (!oikein) { eka = false; b.disabled = true; sfx.no(); return; } b.className = 'iso vast vihr'; for (const x of napit_) x.disabled = x !== b; b.onclick = null; if (eka && palkka) kolikoita(OPISTA); else sfx.coin(); setTimeout(() => { if (paneeli === 'oppi') avaaOppi(id, i + 1); }, 900); }}); return b; });
  avaa('oppi', `KYSYMYS ${i - 2}/3`, el('p', {className: 'asia', textContent: q[0]}), ...napit_);
}
const opistaSaa = (id, o = seuraava(id)) => muisti.opit[id] !== juhlaVuosi(o) && (auki(o, tanaanN()) || vaihe(tanaanN()).seur.j.id === id);

// --- Rekvisiittakauppa ---
const kuvakkeet = new Map(); let hylly = 'h', kuvajono = [];
const kuvaan_ = (t, e) => { const k = t.avain + muisti.asu; if (kuvakkeet.has(k)) e.append(kuvakkeet.get(k)); else kuvajono.push([k, t, e]); };
function piirraKuvake() { const q = kuvajono.shift(); if (!q) return; const [k, t, e] = q; if (!e.isConnected) return; const c = kuvake(piirturi, t.laji === 'b' ? {...ASUT[muisti.asu], lisa: t.f} : muisti.asu, t.laji === 'h' ? hattu(t.id) : null, t.laji === 'b'); kuvakkeet.set(k, c); e.append(c); }
function avaaKauppa() {
  const on = (l, id) => muisti[l] === id, pue = (l, id) => { muisti[l] = id; talleta(); muuttui(); avaaKauppa(); }, kortit = [el('button', {className: 'tuote' + (on(hylly, '') ? ' paalla' : ''), onclick: () => pue(hylly, '')}, el('i', {}, ...(hylly === 'f' ? TAHTIVARIT.perus.slice(0, 3).map(c => { const p = el('u', {className: 'tahti'}); p.style.background = c; return p; }) : [])), el('b', {textContent: hylly === 'h' ? 'Juhlan oma hattu' : hylly === 'f' ? 'Keltainen tähti' : 'Ei mitään'}), el('small', {textContent: on(hylly, '') ? 'Käytössä' : 'Ota käyttöön'}))];
  kuvajono = []; for (const t of TUOTTEET.filter(t => t.laji === hylly)) { const omistaa = muisti.omat[t.avain], kuva = el('i'); if (t.laji === 'h' || t.laji === 'b') kuvaan_(t, kuva); else for (const c of (t.laji === 'f' ? TAHTIVARIT : JALJET)[t.id]) { const p = el('u', {className: t.laji === 'f' ? 'tahti' : ''}); p.style.background = c; kuva.append(p); }
    kortit.push(el('button', {className: 'tuote' + (on(t.laji, t.id) ? ' paalla' : ''), disabled: !omistaa && muisti.kolikot < t.hinta, onclick() { if (!omistaa) { if (muisti.kolikot < t.hinta) return; muisti.kolikot -= t.hinta; muisti.omat[t.avain] = 1; sfx.buy(); piirraKalenteriNappi(); } pue(t.laji, t.id); if (t.laji === 'f') sfx.tahti(.7); }}, kuva, el('b', {textContent: t.nimi}), el('small', {textContent: on(t.laji, t.id) ? 'Käytössä' : omistaa ? 'Ota käyttöön' : `${t.hinta} kolikkoa`}))); }
  avaa('kauppa', 'JUHLAKAUPPA', el('div', {className: 'kassa'}, el('b', {textContent: muisti.kolikot}), el('span', {textContent: 'kolikkoa. Lisää saa purkamalla ja laittamalla koristeita, oppimalla juhlista ja juhlimalla.'})), el('div', {className: 'rivi'}, ...Object.entries(LAJIT).map(([k, n]) => el('button', {className: hylly === k ? 'sini' : '', textContent: n, onclick() { hylly = k; $('pSisus').scrollTop = 0; avaaKauppa(); }}))), el('div', {className: 'hylly'}, ...kortit));
}

function nimikentta() { return el('label', {}, 'Nimesi kavereiden juhlissa (keksi lempinimi)', el('input', {id: 'nimi', maxLength: 12, value: muisti.nimi, autocomplete: 'off', oninput() { muisti.nimi = this.value.trim() || 'Juhlija'; talleta(); }, onchange: muuttui})); }
function muuttui() { mina.p = profiili(); mina.arkki = null; if (net.mode === 'guest') toHost({t: 'look', p: profiili()}); else if (net.mode === 'host') broadcast({t: 'pl', pl: nimet()}); hudAvain = ''; hud(); }
function varit() { return ASUT.map((a, i) => { const b = el('button', {className: 'vari', textContent: muisti.asu === i ? '✓' : '', onclick() { muisti.asu = i; talleta(); muuttui(); piirraVarit(); if (paneeli === 'valikko') avaaValikko(); sfx.tahti(.4); }}); b.style.background = a.paa; b.setAttribute('aria-label', a.nimi); b.setAttribute('aria-pressed', muisti.asu === i); return b; }); }
const piirraVarit = () => $('varit').replaceChildren(...varit());
function avaaValikko() {
  const kytkin = (k, s, t) => el('button', {textContent: `${t}: ${muisti[k] ? 'päällä' : 'pois'}`, onclick() { muisti[k] = !muisti[k]; sound[s] = muisti[k]; talleta(); avaaValikko(); }}), v = el('div', {className: 'rivi'}, ...varit()); for (const b of v.children) b.style.flex = '0 0 48px'; const koodilla = net.mode !== 'solo';
  avaa('valikko', 'VALIKKO', el('button', {className: 'iso kelt', textContent: 'JATKA', onclick: sulje}), el('div', {className: 'rivi'}, el('button', {className: 'koko'}), kytkin('aani', 'on', 'Äänet'), kytkin('musiikki', 'music', 'Musiikki')), el('div', {className: 'rivi'}, el('button', {className: 'pink', textContent: koodilla ? 'KUTSU KAVEREITA' : 'KAVEREIDEN KANSSA', onclick: () => koodilla ? avaaHuone() : avaaKaverit()}), el('button', {textContent: 'KAUPPA', onclick: avaaKauppa}), el('button', {textContent: 'LOPETA', onclick: lopeta})), ...(koodilla ? [nimikentta()] : []), v,
    el('p', {textContent: `${TARINAT[paikka.id] && !paikka.aukio ? TARINAT[paikka.id].ohje : 'Laita koristeet kuntoon ja kerää kolikoita.'} Tähtihyppy nostaa korkealle ja työntää kaikkea ympäriltä.`}), el('p', {textContent: 'Näppäimet: nuolet tai WASD liikkuu, välilyönti hyppää, F tekee tähtihypyn, E tekee juhlan oman jutun, Q ja numerot 1–6 äänet, hiiren rulla zoomaa.'})); kokoNappi();
}
function qr(t) { const q = window.qrcode(0, 'M'); q.addData(t); q.make(); const d = el('div', {className: 'qr'}); d.innerHTML = q.createSvgTag({cellSize: 4, margin: 12, scalable: true}); d.setAttribute('role', 'img'); d.setAttribute('aria-label', 'QR-koodi'); return d; }
function avaaKaverit(koodi = '') {
  const virhe = el('p', {className: 'virhe'}), kentta = el('input', {id: 'koodi', placeholder: 'HASSU MURSU', maxLength: 30, value: koodi, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false}); virhe.setAttribute('role', 'alert'); kentta.setAttribute('aria-label', 'Juhlien koodi');
  const tyo = async (b, sana, f, sitten) => { virhe.textContent = ''; const v = b.textContent; tee.disabled = mene.disabled = true; b.textContent = sana; irrota(); try { const r = await f(); if (paneeli !== 'kaverit') { leave(); huone(); return; } sitten(r); } catch (e) { virhe.textContent = e.message; } tee.disabled = mene.disabled = false; b.textContent = v; };
  const tee = el('button', {className: 'iso kelt', textContent: 'JÄRJESTÄ JUHLAT', onclick() { tyo(tee, 'JÄRJESTETÄÄN…', () => host(), () => { mina.p = profiili(); if (tila === 'alku') aloita(); lopetaPuhe(); huone(); avaaHuone(); }); }});
  const mene = el('button', {className: 'iso pink', textContent: 'LIITY', onclick() { tyo(mene, 'LIITYTÄÄN…', () => join(kentta.value, profiili()), m => { omaId = net.id; if (tila === 'alku') aloita(); mina.p = profiili(); sisaan(m); sulje(); ilmoita(`Tervetuloa juhliin!`, 1800); }); }}); kentta.onkeydown = e => { if (e.key === 'Enter') mene.click(); };
  avaa('kaverit', 'KAVEREIDEN KANSSA', el('p', {textContent: `Samoihin juhliin mahtuu ${PELAAJIA} pelaajaa. Vain koodin saaneet pääsevät mukaan.`}), nimikentta(), tee, el('h3', {textContent: 'Saitko koodin?'}), kentta, mene, virhe);
}
const pinggi = () => net.ping ? `Viive isäntään ${net.ping} ms, ${{direct: 'suoraan laitteesta toiseen', relay: 'välityspalvelimen kautta (hitaampi)'}[net.route] || 'reittiä etsitään'}.` : '';
function avaaHuone() {
  if (net.mode === 'solo') { sulje(); return; } const l = `${SIVU}#j-${net.code.toLowerCase().replace(' ', '-')}`, k = el('button', {textContent: 'KOPIOI LINKKI', onclick() { navigator.clipboard?.writeText(l).then(() => { k.textContent = 'KOPIOITU!'; }, () => { k.textContent = l; }); }});
  avaa('huone', 'JUHLIEN KOODI', el('p', {textContent: 'Sano kaverille nämä kaksi sanaa tai näytä QR-koodi:'}), el('div', {className: 'koodi', textContent: net.code}), qr(l), k, el('p', {textContent: `Juhlijat ${pelaajat.size + 1}/${PELAAJIA}: ${[muisti.nimi, ...[...pelaajat.values()].map(q => q.p.n)].join(', ')}`}), el('p', {textContent: net.mode === 'host' ? 'Sinä olet isäntä. Pidä peli auki, muuten juhlat loppuvat kaikilta.' : pinggi()}), el('button', {className: 'iso kelt', textContent: 'JUHLIMAAN!', onclick: sulje}));
}
const huoneTeksti = () => `${net.code} · ${pelaajat.size + 1}/${PELAAJIA}${net.ping ? ` · ${net.ping} ms` : ''}`;
function huone() { const b = $('huone'); b.hidden = net.mode === 'solo'; b.textContent = huoneTeksti(); if (paneeli === 'huone') avaaHuone(); }
setInterval(() => { if (net.mode === 'guest') { $('huone').textContent = huoneTeksti(); if (silence() > 4000 && !uni) ilmoita('Yhteys pätkii…', 1500); } if (net.mode === 'host' && W) try { sessionStorage.setItem('juhla-isanta', JSON.stringify({koodi: net.code, W, k: [...palaajat, ...[...pelaajat.values()].filter(q => q.kuka).map(q => [q.kuka, W.sc[q.id] || 0])], aika: Date.now()})); } catch { /* ei muistia */ } }, 1000);
let hudAvain = '', vihjeOli = null;
function hud() {
  if (!W || !paikka || !mina.p) return; const me = oma(), l = [[mina.p, W.sc[me] || 0, 1], ...[...pelaajat.values()].map(q => [q.p, W.sc[q.id] || 0])].sort((p, q) => q[1] - p[1]), juhlii = W.ph === 'juhla';
  const v = juhlii ? (paikka.aukio ? '' : 'Tanssi ja huuda, juhlat ovat käynnissä!') : paikka.aukio && isannanLuona() ? 'Paina JUTTELE, niin opit seuraavasta juhlasta!' : vihjeNyt || (W.m ? '' : TARINAT[paikka.id].ohje); if (v !== vihjeOli) { vihjeOli = v; $('vihje').textContent = v; }
  const k = JSON.stringify([W.f, W.v, W.m, W.g, W.r, W.ph, l.map(q => [q[0].n, q[0].c, q[1]])]); if (k === hudAvain) return; hudAvain = k;
  $('mNimi').textContent = paikka.aukio ? `${paikka.tapa === 'purku' ? 'Puretaan' : 'Valmistellaan'}: ${paikka.vj.nimi}` : paikka.vj.nimi; $('mPalkki').firstChild.style.width = `${juhlii ? 100 : W.m / W.g * 100}%`; $('mLuku').textContent = juhlii ? (paikka.aukio ? 'VALMIS!' : 'JUHLAT!') : paikka.aukio ? `${W.m}/${W.g}` : `${Math.floor(W.m)}/${W.g} · kierros ${W.r}`; $('mPalkki').setAttribute('aria-valuenow', W.m); $('mPalkki').setAttribute('aria-valuemax', W.g);
  $('pisteet').hidden = l.length < 2; $('pisteet').replaceChildren(...l.map(([p, s, mina_]) => { const e = el('li', {}, el('span', {textContent: p.n || (mina_ ? 'Sinä' : '')}), el('b', {textContent: Math.round(s * 10) / 10})); e.style.setProperty('--c', ASUT[p.c].paa); return e; }));
}
let napTeksti = ''; function teeNapit() { const s = W?.ph === 'juhla' || !teht.toiminto ? 'TANSSI' : paikka.aukio && isannanLuona() ? 'JUTTELE' : teht.toiminto; if (s !== napTeksti) { napTeksti = s; $('teko').textContent = s; } }
function piirraAlku() { const j = juhla(W?.f || paikka.id), n = tanaanN(), v = vaihe(n), o = seuraava(j.id); $('alkuJuhla').replaceChildren(...(paikka.aukio ? [el('b', {textContent: paikka.tapa === 'purku' ? `${j.nimi} puretaan` : `${j.nimi} valmistellaan`}), `Seuraava juhla: ${v.seur.j.nimi}, avautuu ${avautuu(v.seur)}`] : [el('b', {textContent: j.nimi}), `${koska(o, n)} · ${tilateksti(o, n)} · ${j.maa}`])); }
function aloita() { window.tilasto?.(net.mode === 'solo' ? 'yksin' : 'kavereiden kanssa'); tila = 'peli'; document.body.dataset.tila = 'peli'; if (isanta()) kierros(); unlock(); valvo(); hudAvain = ''; hud(); edellinen = nyt(); zoom = 1.25; mina.p = profiili(); if (net.mode !== 'guest') alkutarina(); huone(); piirraKalenteriNappi(); }
function lopeta() { palaan++; irrota(); leave(); try { sessionStorage.removeItem('juhla-isanta'); } catch { /* ei muistia */ } for (const id of [...pelaajat.keys()]) poista(id); lopetaPuhe(); sulje(); tila = 'alku'; document.body.dataset.tila = 'alku'; $('jatka').hidden = true; huone(); aloitaMaailma(...kotimaailma()); hereilla?.release?.().catch(() => {}); hereilla = null; $('ilmoitus').classList.remove('on'); }
$('pelaa').onclick = () => aloita(); $('kaverit').onclick = () => avaaKaverit(); $('kalenteri').onclick = () => { kk = null; avaaKalenteri(); }; $('valikko').onclick = avaaValikko; $('huone').onclick = avaaHuone; $('kolikkoNappi').onclick = avaaKauppa;
for (const [i, [n, m]] of HUUDOT.entries()) $('huudot').append(el('button', {onclick: () => huuda(i)}, el('b', {textContent: m}), el('small', {textContent: n})));

// --- Kuva ---
let edellinen = nyt(), raketti = 0, kuvaN = 0, tahtoZoom = 1; const kohde = new T.Vector3(-3, 0, -3);
function kameraan(dt) {
  const iso = paikka.iso, pysty = innerWidth < innerHeight, juhlii = W?.ph === 'juhla' && tila === 'peli' && !paikka.aukio; let x, z, y = 0;
  if (tila === 'alku') { const s = rauha ? 0 : Math.sin(A.aika * .2) * .8, w = puolikas * zoom * innerWidth / innerHeight * (pysty ? 0 : .42); const b = iso ? -11 : -5; x = b - w * .707 + s; z = b + w * .707 - s; if (pysty) { x += 7; z += 7; } tahtoZoom = pysty ? 1.05 : 1.12; }
  else if (juhlii) { x = z = iso ? -8 : -4; y = 7; tahtoZoom = pysty ? 1.4 : 1.66; } else if (iso) { const d = rajaa((hyp(mina.x, mina.z) - 23) / 10, 0, 1); x = mina.x - 2.4; z = mina.z - 2.4; y = maanY(mina.x, mina.z) * .8 + mina.y * .45; tahtoZoom = (1.22 + d * (pysty ? .12 : .32)) * omaZoom; } else { const k = teht.rata ? .45 : pysty ? .92 : .8; x = mina.x * k; z = mina.z * k; y = mina.y * .45; if (!teht.rata) { x -= 4; z -= 4; } else z -= teht.rata * 2; tahtoZoom = 1.2 * omaZoom; }
  const u = 1 - Math.exp(-dt * (juhlii || tila === 'alku' ? 1.6 : 3.6)); kohde.x += (x - kohde.x) * u; kohde.y += (y - kohde.y) * u; kohde.z += (z - kohde.z) * u; const v = zoom; zoom += (tahtoZoom - zoom) * (1 - Math.exp(-dt * 1.1)); if (Math.abs(zoom - v) > .0004) rajaus();
  const h = CP * Math.SQRT1_2 * 90; tarina_t = Math.max(0, tarina_t - dt); const r = tarina_t * .8, a = (R() - .5) * r, b = (R() - .5) * r; kamera.position.set(kohde.x + h + a, kohde.y + SP * 90 + b, kohde.z + h - a); kamera.lookAt(kohde.x + a, kohde.y + b, kohde.z - a); TU.k.value.y = (kohde.x - kohde.z) * .7; TU.k.value.z = -(kohde.x + kohde.z) * .4;
}
const FINAALI = {uusivuosi: ['krysanteemi', 'pallo', 'saturnus', 'palmu', 'tahti'], ystava: ['sydan'], aiti: ['sydan', 'kukka'], isa: ['sydan', 'tahti'], hanami: ['kukka'], paasiainen: ['hymy', 'kukka'], heina4: ['tahti', 'krysanteemi', 'paju'], ranska: ['krysanteemi', 'paju'], vappu: ['pallo', 'hymy'], halloween: ['hymy', 'spiraali'], kiina: ['ratina', 'palmu', 'spiraali'], karnevaali: ['palmu', 'spiraali', 'kukka'], itsenaisyys: ['krysanteemi', 'rengas'], tanabata: ['tahti'], kuujuhla: ['rengas', 'saturnus']};
function loppujuhla(dt) { // juhlat räjähtävät käyntiin: vieraat tulevat tanssimaan ja taivas täyttyy
  const t = JUHLA_AIKA - W.tl, q = paikka, ky = Math.min(1, t / 2), [px, pz] = q.pp, n = laatu > 2 ? 10 : 14; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (rauha ? 0 : A.aika * .12), r = 10 + (i % 2) * 2.4 + (1 - ky) * 12, x = Math.sin(a) * r, z = Math.cos(a) * r; if (hyp(x - px, z - pz) < (q.iso ? 8.5 : 6)) continue; A.sprite('vieras' + i % 3, x, z, ky < 1 ? a + Math.PI : a + Math.PI + Math.sin(A.aika * 2 + i) * .4, Math.abs(Math.sin(A.aika * 3.2 + i)) * .6, ky < 1 ? 1 : 0, i, true); if (i % 3 === 0) A.valo(x, z, 6, A.varit[(i + (A.aika * .7 | 0)) % A.varit.length], .7); }
  A.valo(0, 0, 15, A.varit[(A.aika * .7 | 0) % A.varit.length], .9); raketti -= dt; if (raketti <= 0 && W.tl > 1) { raketti = 1.1 + R() * .6; const a = R() * 6.28, o = (R() - .5) * (innerWidth < innerHeight ? 13 : 30), x = px * .7 + o * .7, z = pz * .7 - o * .7, l = FINAALI[q.id], y = 8 + R() * 8; if (A.kerran('vuosi')) { if (q.id === 'uusivuosi') I.ammu('teksti', px * .7, pz * .7, 13, ['#ffd21f', '#fff'], String(q.y)); else I.ammu('hymy', px * .7, pz * .7, 13, ['#ffd21f']); } else I.ammu(l && R() < .75 ? yksi(l) : I.satunnainen(), x, z, y, A.varit); if (R() < .5) sfx.nousu(); H.konfetti(Math.sin(a * 3) * 9, 1, Math.cos(a * 3) * 9, A.varit, 14, 8); q.lehdet?.pyorre(0, 0, .2, 2); }
}
let hidas = 0, mitattu = 0, vapautus = 0;
function kuvaan(ms) {
  requestAnimationFrame(kuvaan); const raaka = Math.max(0, (ms - edellinen) / 1000), dt = rajaa(raaka, 0, .05); edellinen = ms; if (!paikka || !W) return; kuvaN++;
  if (!omaLaatu && raaka < .3 && !document.hidden) { hidas += raaka; if (++mitattu >= 90) { const ka = hidas / mitattu; if (ka > .024 && laatu < LAADUT.length - 1) { laatu++; koko(); } hidas = mitattu = 0; } }
  piirra(dt, raaka);
}
function piirra(dt, raaka = dt) {
  const seis = tauko(), q = paikka, m = q.maasto, peli = tila === 'peli'; A.aika += dt; aikaU.value = A.aika; mina.id = oma(); if (!mina.p) mina.p = profiili(); if (!isanta()) { A.T += dt * TAHTI; const d = kello0 - A.T; if (Math.abs(d) > .4) A.T = kello0; }
  for (const p of pelaajat.values()) { const s = toista(p); if (s) { const k = Math.max(dt, .001); p.vx = (s.x - p.x) / k; p.vz = (s.z - p.z) / k; p.x = s.x; p.y = s.y; p.z = s.z; p.r = s.r; p.v = s.v; p.ilma = !!(s.f & 1); p.tanssi = s.f >> 1 & 1; p.isku = s.f & 4 ? 1 : 0; p.lataus = s.f >> 3 & 7; } }
  N.uusiKuva(); for (const j of arkit.values()) j.j.tyhja(); vihjeNyt = '';
  if (peli) { if (!seis) { liiku(dt); if (isanta()) isannoi(Math.min(.25, raaka)); } verkkoon(raaka); if (puhe && !puhe.este && aikaNyt() - puhe.t > 6) seuraavaRivi(); }
  const juhlii = W.ph === 'juhla' && peli, d2 = seis ? 0 : dt * TAHTI; A.roihu = Math.max(0, A.roihu - dt); TU.revontuli.value = 0;
  if (peli && !juhlii) teht.piirra?.(W.s, A, d2); else if (juhlii && !q.aukio) loppujuhla(dt); else if (!peli && q.q.raketit) { raketti -= dt; if (raketti <= 0) { raketti = 2.8; I.ammu(I.satunnainen(), q.pp[0] + 2 + R() * 8, q.pp[1] + 2 + R() * 8, 8 + R() * 4, A.varit); } }
  // hahmot: omat, muut pelaajat ja juhlan isäntä
  const rata = teht.rata && !juhlii && peli; q.patsas.visible = !rata; q.kiintea.visible = !rata; if (q.iso) maisema(dt, juhlii, peli); for (const p of [mina, ...pelaajat.values()]) {
    if (!p.arkki) p.arkki = pelaajaArkki(p.p, p === mina); p.tahtihyppy = Math.max(0, p.tahtihyppy - dt * 1.4); const my = maanY(p.x, p.z), kotona = !peli && p === mina, y = p.y + my, as = asentoNyt({tahtihyppy: p.tahtihyppy, ilmassa: p.ilma || p.isku > 0, v: p.v, tanssi: p.tanssi || kotona || (juhlii && p.v < .1), t: A.aika + p.id * .37}); if (!peli && p !== mina) continue;
    p.arkki.j.lisaa(p.x, y, p.z, p.isku > 0 ? A.aika * 14 : p.r, as, 1, my); if (teht.pimeys && !juhlii && !q.aukio) A.valo(p.x, p.z, 4.2, '#fff2d8', .55);
    for (let i = 0; i < p.lataus && (p === mina || pelaajat.size < 5); i++) { const e = (i - 1.5) * 1.5, by = y + 4.9 + Math.sin(A.aika * 3 + i) * .09, bx = p.x + e * .36, bz = p.z - e * .36; N.lappu('pl' + p.id + '_' + i, '●', bx, by, bz, PALLOT[i], .7); }
    if (p.p.n && p !== mina) N.lappu('n' + p.id, p.p.n, p.x, y + 5.5, p.z, '#fff', .8, .95); if (p.huuto) { const t = A.aika - p.huuto.t; if (t > 1.4) p.huuto = null; else { N.lappu('h' + p.id, HUUDOT[p.huuto.i][1], p.x, y + 5.7 + Math.min(1, t * 5) * .9, p.z, ASUT[p.p.c].paa, 1.7 - Math.max(0, t - 1) * 2, 1); for (let k = 0; k < 2; k++) { const u = t * 1.1 - k * .25; if (u > 0 && u < 1) N.rengas('hr' + p.id + k, p.x, p.z, 1 + u * 7, ASUT[p.p.c].paa, 1 - u, A.maaY() + (q.iso ? kumpu(p.x, p.z) : 0) + .05); } salama(p.x, p.z, ASUT[p.p.c].paa, .25, 8, .15); } }
    // jäljet: lumi ja hiekka painuvat, vesi lainehtii ja lehdet lentävät
    const j = p.jalki, e = j[0]; if (!e || hyp(p.x - e[0], p.z - e[1]) > .3) { j.unshift([p.x, p.z, p.r]); if (j.length > 240) j.length = 240; if (e && p.y < .6) { if (q.laji === 'lumi') { m.paina(p.x, p.z, .78, .06, .1); if (R() < .2) H.pollahdys(p.x, my + .1, p.z, '#fff', 2, 2.4); } else if (q.laji === 'hiekka') m.paina(p.x, p.z, .6, .22, .12); else if (m.v) m.tippa(p.x, p.z, .9, -.09); else if (teht.kasvit?.kaatuu) m.paina(p.x, p.z, .9, .1, .02); q.lehdet?.tuuppaa(p.x, p.z, 1.7, 4 * p.v, .5); const v = JALJET[p.p.j]; if (v && j.length % 2) H.hiukka(p.x + (R() - .5) * .6, my + .35, p.z + (R() - .5) * .6, (R() - .5) * .6, .8 + R(), (R() - .5) * .6, yksi(v), .26, 1.3, {g: -.3, k: 1.5}); } }
  }
  if (!rata && q.laji !== 'tahdet') { const [hx, hz] = q.hp, y = maanY(hx, hz); q.isanta.j.lisaa(hx, y, hz, Math.PI / 4 + (peli && hyp(mina.x - hx, mina.z - hz) < 9 ? kulma(Math.atan2(mina.x - hx, mina.z - hz) - Math.PI / 4) : 0), asentoNyt({v: 0, tanssi: juhlii || !peli, t: A.aika}), 1, y); if (peli && q.aukio && !juhlii) { N.lappu('kysy', '?', hx, y + 5.6 + Math.sin(A.aika * 2) * .2, hz, '#ffd21f', 1.5); N.rengas('kysy', hx, hz, 2.4, '#ffd21f', .6, .1); A.valo(hx, hz, 5, '#ffd27a', .6); } }
  q.moko.visible = !rata && !juhlii && q.laji !== 'tahdet'; q.iloinen.visible = juhlii && q.laji !== 'tahdet'; if (q.iloinen.visible) { q.iloinen.position.y = Math.abs(Math.sin(A.aika * 6)) * 1.2 + .1; q.iloinen.rotation.y = Math.PI / 4 + Math.sin(A.aika * 3) * .5; }
  if (q.aukio) { const k = rajaa(W.m / W.g, 0, 1), k2 = q.tapa === 'valmistelu' ? .25 + k * .75 : 1 - k * .7, s = peli ? q.koko0 * (q.sk = (q.sk ?? k2) + (k2 - (q.sk ?? k2)) * Math.min(1, dt * 3)) : q.koko0; q.patsas.scale.setScalar(s); } else if (juhlii && !rauha) q.patsas.scale.setScalar(q.koko0 * (1 + Math.max(0, Math.sin(A.aika * 4)) * .015));
  if (q.patsas.visible) for (const l of q.liikkuvat) l.liike(l.g, rauha ? A.aika * .4 : A.aika, dt); if (!rata) { A.valo(...q.pp, q.iso ? 13 : 9, A.varit[0], .6); }
  for (let i = lyhdyt.length - 1; i >= 0; i--) { const l = lyhdyt[i]; l.t += dt; l.y += dt * (1.1 + l.t * .12); l.x += Math.sin(l.t * .8 + i) * dt * .5; if (l.y > 26) { lyhdyt.splice(i, 1); continue; } const g = A.malli('taivaslyhty' + l.c, i, k => { k.b(1, 1.2, 1, l.c, 0, 0, 0, {t: 'valo', r: .2}); k.b(.7, .14, .7, '#8a5a36', 0, -.1, 0); }); g.position.set(l.x, l.y, l.z); A.hehku(l.x, l.y + .5, l.z, l.c, 6); A.valo(l.x, l.z, 5, l.c, Math.max(0, 1 - l.y / 14)); }
  if (q.saa) { const u = q.saa.material.uniforms; u.t.value = A.aika; u.kes.value.set(kohde.x, kohde.y, kohde.z); }
  if (!seis) { m.askel(); q.lehdet?.askel(dt); } H.paivita(dt); I.paivita(dt, ppu); kameraan(dt); valaistus(dt); paivitaValot(dt); N.valmis(); for (const j of arkit.values()) j.j.valmis();
  if (peli) { hud(); teeNapit(); } if (kuvajono.length && paneeli === 'kauppa') piirraKuvake(); if (kuvaN % [1, 2, 3, 5, 40][laatu] === 0) piirturi.shadowMap.needsUpdate = true; if ((vapautus += dt) > 4) { vapautus = 0; vapautaMuut(kaytossa); }
  piirturi.info.reset(); kuvaa(piirturi, kohtaus, kamera, innerHeight * piirturi.getPixelRatio());
}
// Valolyhdyt syttyvät, kun joku kulkee ohi, ja kaukana juhlapaikasta valonhiput näyttävät tietä sinne.
let hippu = 0; function maisema(dt, juhlii, peli) {
  LYHDYT.forEach(([x, z], i) => { if (paikka.laji === 'vesi') { x *= .72; z *= .72; } const y = maanY(x, z), on = W.ly >> i & 1, k = lyhtyT[i] += ((on ? 1 : 0) - lyhtyT[i]) * Math.min(1, dt * 1.4); A.malli('valolyhty', i, k => valolyhty(k, paikka.maa.v[2])).position.set(x, y - .2, z); if (hyp(x - kohde.x, z - kohde.z) > 40) return; if (k < .9) A.hehku(x, y + 2.7, z, '#8fa8d8', 1.6 + Math.sin(A.aika * 1.5 + i) * .4); if (k > .02) { A.malli('lyhtyliekki', i, k => k.b(.6, .8, .6, '#ffdc8a', 0, 0, 0, {t: 'valo', r: .1})).position.set(x, y + 2.25, z); A.hehku(x, y + 2.7, z, '#ffc86a', 9 * k); A.valo(x, z, 10, '#ffcf8a', .9 * k); N.sade('ly' + i, x, y + 3.6, z, x, y + 26, z, '#ffe6b0', .22 * k, 1.5); } });
  if (kaikkiPalaa()) TU.revontuli.value = Math.max(TU.revontuli.value, .5); const d = hyp(mina.x, mina.z); if (peli && !juhlii && d > 22 && (hippu -= dt) < 0) { hippu = .28; const a = Math.atan2(-mina.x, -mina.z) + (R() - .5) * .5, r = 3 + R() * 3; I.kipinoi(mina.x + Math.sin(a) * r, maanY(mina.x, mina.z) + 1.2 + R() * 2.5, mina.z + Math.cos(a) * r, Math.sin(a) * 9, .8, Math.cos(a) * 9, '#ffe2a0', .3, 2.6, {k: .5, g: -.2}); }
}
I.paukku(l => { if (tila === 'peli') (l === 'ratina' ? sfx.rasahdus : sfx.boom)(); });

// --- Käynnistys ---
function kaynnista() {
  mina.p = profiili(); const testi = TESTI && location.hash.match(/^#t-(\w+)$/); aloitaMaailma(...(testi && juhla(testi[1]) ? [testi[1], juhlaVuosi(seuraava(testi[1])), 'juhla'] : kotimaailma())); piirraAlku(); piirraKalenteriNappi(); setInterval(paivanVaihto, 60000); piirraVarit(); kokoNappi(); requestAnimationFrame(kuvaan); setTimeout(() => $('lataus').classList.add('pois'), 60);
  try { const v = JSON.parse(sessionStorage.getItem('juhla-isanta') || 'null'); if (v && Date.now() - v.aika < 18e5 && juhla(v.W?.f)) { const b = $('jatka'); b.hidden = false; b.textContent = `JATKA JUHLIA ${v.koodi}`; b.onclick = async () => { b.disabled = true; b.textContent = 'AVATAAN UUDESTAAN…'; try { for (const [k, s] of v.k || []) palaajat.set(k, s); await host(v.koodi); aloitaMaailma(v.W.f, v.W.y, v.W.v); W.r = v.W.r; kierros(); Object.assign(W, {m: Math.min(v.W.m, W.g * .95), sc: {0: v.W.sc[0] || 0}}); const {m: mm} = W; aloita(); W.m = mm; lopetaPuhe(); huone(); tahraa = true; b.hidden = true; } catch (e) { b.textContent = e.message || 'Ei onnistunut'; } b.disabled = false; }; } } catch { /* ei jatkettavaa */ }
  const linkki = () => { const m = location.hash.match(/^#j-([a-z]+-[a-z]+)$/i); if (m && net.mode === 'solo') { history.replaceState(null, '', location.pathname); avaaKaverit(cleanCode(m[1])); } }; linkki(); addEventListener('hashchange', linkki);
  if (globalThis.__juhlaTesti) Object.assign(__juhlaTesti, {A, teht: () => teht, muisti, N, siirry, piirra, puhe: () => puhe, vaihda: id => siirry(id, juhlaVuosi(seuraava(id)), 'juhla'), lopetaPuhe, avaaOppi, avaaKauppa, ohja, teko, tekoYlos, tahtihyppaa, napit});
  window.__juhla = {katkaise, mina, pelaajat, net, piirturi, get W() { return W; }, get paikka() { return paikka; }, get tila() { return tila; }, get laatu() { return laatu; }, asetaLaatu(n) { omaLaatu = true; laatu = n; koko(); }};
}
// Fontit ensin, jotta merkki ja nimilaput piirtyvät oikealla kirjasimella.
setTimeout(() => Promise.race([document.fonts.load('40px Lilita'), new Promise(r => setTimeout(r, 1500))]).then(kaynnista, kaynnista), 30);
