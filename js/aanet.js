// Kaikki äänet tehdään koodilla. Pierut ovat Pierupelistä (js/sound.js), muu on Juhlapelin omaa: pehmeitä sävyjä,
// pitkä kaiku, hiljainen tuuli ja hitaasti vaeltava musiikki.
let ac, out, music, noise, kaiku, tuuliF, tuuliG;
export const sound = {on: true, music: true};
export function unlock() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = .5; const pehmea = ac.createBiquadFilter(); pehmea.type = 'lowpass'; pehmea.frequency.value = 5200; out.connect(pehmea).connect(ac.destination);
    // kaiku: kaksi hidasta viivettä ristissä, kevyt tabletillekin
    kaiku = ac.createGain(); kaiku.gain.value = .55; const d1 = ac.createDelay(1), d2 = ac.createDelay(1), g1 = ac.createGain(), g2 = ac.createGain(), kf = ac.createBiquadFilter(); d1.delayTime.value = .31; d2.delayTime.value = .47; g1.gain.value = .52; g2.gain.value = .5; kf.type = 'lowpass'; kf.frequency.value = 1700; kaiku.connect(kf).connect(d1); d1.connect(g1).connect(d2); d2.connect(g2).connect(d1); d1.connect(out); d2.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const w = ac.createBufferSource(); w.buffer = noise; w.loop = true; tuuliF = ac.createBiquadFilter(); tuuliF.type = 'lowpass'; tuuliF.frequency.value = 320; tuuliG = ac.createGain(); tuuliG.gain.value = 0; w.connect(tuuliF).connect(tuuliG).connect(out); w.start();
  }
  if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
}
export function sleep(yes) { if (ac) (yes ? ac.suspend() : ac.resume()).catch(() => {}); }
const ready = () => sound.on && ac && ac.state === 'running';

// Every fart is one of these voices, never the same one twice in a row.
// p = pitch over time (times the base), base = Hz, d = seconds, trem = flutter per second (0 = smooth), wob = random wobble,
// type = wave, cut = brightness, wet = bubbly noise, vib = [speed, depth], gaps = pauses that chop it up.
const VOICES = {
  classic: {base: 150, p: [1.3, 1, .7], d: .5, trem: 38, wob: .3, cut: 900},
  short: {base: 175, p: [1.2, .8], d: .2, trem: 40, wob: .3, cut: 1000},
  squeak: {base: 620, p: [.8, 1.5, 1.2, 1.9], d: .45, trem: 0, wob: .05, cut: 3200, vib: [19, .06]},
  wet: {base: 88, p: [1, 1.2, .8], d: .7, trem: 21, wob: .55, cut: 700, wet: .5},
  motorboat: {base: 72, p: [1, 1.1, 1, .6], d: 1.1, trem: 15, wob: .1, cut: 800},
  tuba: {base: 82, p: [1, 1, 1.5, 1.5, 1, 1], d: .9, trem: 0, wob: .02, cut: 620, type: 'square'},
  balloon: {base: 480, p: [1.4, 1.1, 1.3, .9, 1, .35], d: 1.25, trem: 31, wob: .22, cut: 2600, vib: [9, .12]},
  duck: {base: 300, p: [1, 1.25, .8], d: .16, trem: 0, wob: .05, cut: 1700, type: 'square', times: 3},
  question: {base: 130, p: [.9, .8, .9, 2.4], d: .65, trem: 34, wob: .12, cut: 1300},
  machine: {base: 140, p: [1, .9], d: .07, trem: 0, wob: .1, cut: 1100, times: 8},
  door: {base: 210, p: [.7, 1.1, .9, 1.5, 1.2, 1.8], d: 1.2, trem: 13, wob: .06, cut: 2100},
  ghost: {base: 260, p: [1, 1.6, .8, 1.3, .6], d: 1.3, trem: 0, wob: 0, cut: 1200, type: 'triangle', vib: [6, .09]},
  elephant: {base: 230, p: [.8, 2, 2.3, 1.6], d: .8, trem: 47, wob: .1, cut: 2300, wet: .1},
  yodel: {base: 220, p: [1, 1, 1.75, 1.75, 1, 1, 1.75, .8], d: 1, trem: 29, wob: .04, cut: 1500, jump: true},
  whale: {base: 55, p: [1.4, .8, 1.6, .6], d: 1.6, trem: 9, wob: .15, cut: 480},
  alien: {base: 330, p: [1, 1], d: .85, trem: 0, wob: 0, cut: 2600, type: 'square', vib: [13, .45]},
  zipper: {base: 90, p: [.7, 4.5], d: .3, trem: 60, wob: .1, cut: 2600, wet: .2},
  hiccup: {base: 170, p: [.8, 1.7], d: .11, trem: 0, wob: .1, cut: 1500, times: 4, slow: .13},
  silent: {base: 60, p: [1, 1], d: .9, trem: 0, wob: 0, cut: 300, wet: 1.1, hush: true}
};
export const FARTS = Object.keys(VOICES);
let lastFart = '', busy = 0;
function voice(name, size, vol, at) {
  const V = VOICES[name], t0 = ac.currentTime + at, tune = (1.18 - size * .42) * (.88 + Math.random() * .24), d = V.d * (.75 + size * .6), n = V.times || 1; let t = t0;
  for (let k = 0; k < n; k++) {
    const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = V.type || 'sawtooth'; f.type = 'lowpass'; f.frequency.value = V.cut; f.Q.value = 5;
    const loud = (V.hush ? .05 : V.type ? .12 : .22) * vol, base = V.base * tune * (1 - k * .04), step = .012; o.frequency.setValueAtTime(base * V.p[0], t); g.gain.setValueAtTime(0, t);
    for (let x = step; x < d; x += step) {
      const u = x / d * (V.p.length - 1), i = Math.min(V.p.length - 2, Math.floor(u)), m = V.jump ? V.p[i] : V.p[i] + (V.p[i + 1] - V.p[i]) * (u - i);
      const vib = V.vib ? Math.sin(x * V.vib[0] * 6.28) * V.vib[1] : 0, flap = V.trem ? .5 + .5 * Math.sign(Math.sin(x * V.trem * 6.28 + Math.sin(x * 11) * 2)) : 1;
      o.frequency.linearRampToValueAtTime(Math.max(25, base * m * (1 + vib + (Math.random() - .5) * V.wob)), t + x);
      g.gain.linearRampToValueAtTime(loud * (.12 + .88 * flap) * Math.min(1, x / .03) * Math.sqrt(1 - x / d), t + x);
    }
    g.gain.linearRampToValueAtTime(0, t + d); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + d + .03);
    t += d + (V.slow || .035);
  }
  if (V.wet) { // bubbles
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(), long = t - t0; s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = V.hush ? 900 : 420; f.Q.value = V.hush ? 1 : 3; g.gain.setValueAtTime(0, t0);
    for (let x = .03; x < long; x += .03) g.gain.linearRampToValueAtTime(V.wet * vol * (V.hush ? .3 : Math.random() < .5 ? .7 : .05) * (1 - x / long), t0 + x);
    g.gain.linearRampToValueAtTime(0, t0 + long); s.connect(f).connect(g).connect(out); s.start(t0); s.stop(t0 + long + .02);
  }
  return t - t0;
}
// size: 0 small … 1 enormous. how: 'short' = just a quick one, 'any' = the strangest ones too, or the name of a voice.
export function fart(size = .5, vol = 1, how = 'normal') {
  if (!ready() || busy > ac.currentTime + 1.2) return;
  const small = ['short', 'short', 'classic', 'squeak', 'duck', 'zipper', 'hiccup'], odd = FARTS.filter(q => q !== 'short');
  const list = VOICES[how] && how !== 'short' ? [how] : how === 'short' || size < .12 ? ['short'] : how === 'any' || Math.random() < .5 ? odd : size < .35 ? small : odd.filter(q => q !== 'silent');
  const free = list.filter(q => q !== lastFart), name = (free.length ? free : list)[Math.random() * (free.length || list.length) | 0]; lastFart = name;
  let len = voice(name, size, vol, 0);
  if (size > .85) { // the really big ones end with a surprise
    const end = ['squeak', 'duck', 'question', 'hiccup', 'zipper'][Math.random() * 5 | 0]; if (Math.random() < .6) len += .12 + voice(end, .3, vol * .8, len + .12);
  }
  if (name !== 'short') busy = Math.max(busy, ac.currentTime) + len * .5;
}
// pehmeä sävel: syttyy hitaasti, sammuu pitkään ja soi kaiussa
function tone(f0, f1, d, type = 'sine', vol = .18, at = 0, syty = .012, kaikuun = .6) {
  if (!ready()) return;
  const t = ac.currentTime + Math.max(0, at), o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + syty); g.gain.exponentialRampToValueAtTime(.0008, t + d);
  o.connect(g).connect(out); if (kaikuun) { const k = ac.createGain(); k.gain.value = kaikuun; g.connect(k).connect(kaiku); } o.start(t); o.stop(t + d + .02);
}
function hiss(d, freq, vol) {
  if (!ready()) return;
  const t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq * .8; f.Q.value = .7;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * .5, t + Math.min(.12, d * .3)); g.gain.exponentialRampToValueAtTime(.001, t + d);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 1.2); s.stop(t + d);
}
const hz = n => 440 * 2 ** ((n - 69) / 12), kello = (n, d = 1, at = 0, vol = .14) => { tone(hz(n), hz(n), d, 'sine', vol, at); tone(hz(n + 12), hz(n + 12), d * .6, 'sine', vol * .3, at); tone(hz(n + 19), hz(n + 19), d * .25, 'sine', vol * .1, at); };
export const sfx = {
  coin() { kello(79, .9, 0, .1); kello(86, 1.1, .09, .09); }, jump() { tone(240, 400, .22, 'sine', .12, 0, .02, .2); }, swing() { hiss(.3, 1200, .25); }, hit() { tone(180, 90, .2, 'sine', .22); hiss(.12, 600, .25); }, hurt() { tone(300, 150, .45, 'triangle', .13); },
  boom() { tone(82, 40, 1.4, 'sine', .3, 0, .03, .8); hiss(1.1, 170, .5); }, buy() { [67, 71, 74, 79].forEach((n, i) => kello(n, 1.2, i * .11, .1)); }, no() { tone(196, 165, .5, 'sine', .13, 0, .03); }, flag() { kello(72, .8, 0, .1); kello(79, 1, .13, .1); },
  win() { [60, 67, 72, 76, 79, 84].forEach((n, i) => kello(n, 2.4, i * .2, .11)); }, zap() { tone(900, 300, .3, 'sine', .08); }, quack() { for (const at of [0, .14]) tone(480, 330, .12, 'triangle', .09, at); }, meow() { tone(560, 820, .16, 'sine', .12); tone(820, 480, .3, 'sine', .12, .15); },
  glitter() { [88, 91, 95, 98].forEach((n, i) => kello(n, .9, i * .08, .035)); }, laugh() { [0, .18, .36].forEach((at, i) => tone(380 - i * 30, 270 - i * 20, .16, 'triangle', .1, at)); }, horn() { tone(174, 174, 1.6, 'triangle', .12, 0, .3); tone(220, 220, 1.6, 'sine', .1, 0, .3); }, freeze() { [91, 86, 93].forEach((n, i) => kello(n, .8, i * .09, .06)); },
  liekki() { hiss(.8, 480, .3); kello(64, 1.2, 0, .08); }, puh() { hiss(.5, 420, .3); }, tumps() { tone(95, 48, .3, 'sine', .28, 0, .01, .2); }, pling() { kello(81, 1, 0, .1); }, basso() { tone(98, 62, .5, 'sine', .22, 0, .02, .3); }, hihat() { hiss(.09, 4200, .07); }, rumpu() { tone(140, 65, .4, 'sine', .25); this.pling(); }, rumpu2() { tone(120, 60, .4, 'sine', .18); }, suihku() { hiss(.4, 1200, .22); }, loiske() { hiss(.6, 700, .3); },
  tuuli(v = 1) { hiss(2.6, 380, .7 * v); }, kuorsaus(v = 1) { tone(70, 95, .8, 'triangle', .1 * v, 0, .2); }, ini() { tone(880, 930, .7, 'sine', .012, 0, .2); }, pisto() { tone(620, 330, .2, 'sine', .1); }, putous() { tone(520, 120, 1.1, 'sine', .14, 0, .05); }, nousu() { tone(280, 900, 1, 'sine', .025, 0, .2); }, rasahdus() { for (let i = 0; i < 4; i++) setTimeout(() => hiss(.08, 2200 + Math.random() * 1500, .1), 500 + Math.random() * 900); },
  boing() { tone(200, 480, .35, 'sine', .15, 0, .02, .3); }, roar() { tone(98, 52, 1.3, 'triangle', .24, 0, .15); hiss(1, 220, .3); }
};
// Musiikki ei koskaan toistu samanlaisena: hidas sointumatto vaihtuu joka kahdeksas sekunti, ja sen päällä soi harvakseltaan
// yksittäisiä kellon ja huilun ääniä soinnun sävelistä. Joka vuodenajalla on omat soinnut. Loppujuhlassa ääniä on enemmän.
const SOINNUT = {
  talvi: [[45, 52, 57, 60, 64], [41, 48, 57, 60, 67], [48, 55, 59, 64, 67], [43, 50, 57, 59, 62]], kevat: [[48, 55, 60, 64, 71], [45, 52, 60, 64, 67], [41, 48, 57, 64, 69], [43, 50, 59, 62, 69]],
  kesa: [[43, 50, 59, 62, 66], [48, 55, 59, 64, 67], [40, 47, 55, 62, 67], [50, 57, 62, 64, 69]], syksy: [[50, 57, 60, 65, 69], [46, 53, 62, 65, 69], [41, 48, 57, 60, 67], [48, 55, 60, 62, 67]]
};
let seur = 0, sointu = 0, seurKello = 0, vauhti = false, aika0 = 0;
export function setTune(name, fast = false) { vauhti = fast; if (music !== name) { music = name; sointu = 0; } if (fast) seur = Math.min(seur, aika0); }
function matto(l, at, d, vol) { // sointu, jossa kaksi hieman eri vireistä ääntä aaltoilee hiljaa
  const t = ac.currentTime + at, f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(vauhti ? 1300 : 800, t + d * .5); f.frequency.linearRampToValueAtTime(260, t + d + 3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 3); g.gain.setValueAtTime(vol, t + d - .5); g.gain.linearRampToValueAtTime(0, t + d + 3.5); f.connect(g); g.connect(out); g.connect(kaiku);
  l.forEach((n, i) => { for (const e of i < 2 ? [0] : [-5, 5]) { const o = ac.createOscillator(); o.type = i ? 'triangle' : 'sine'; o.frequency.value = hz(n); o.detune.value = e; o.connect(f); o.start(t); o.stop(t + d + 3.6); } });
}
function huilu(n, at, d, vol) { const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(hz(n) * .985, t); o.frequency.linearRampToValueAtTime(hz(n), t + .25); v.frequency.value = 4.6; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(hz(n) * .006, t + d * .7); v.connect(vg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .35); g.gain.linearRampToValueAtTime(vol * .7, t + d * .7); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g); g.connect(out); g.connect(kaiku); for (const q of [o, v]) { q.start(t); q.stop(t + d + .1); } }
setInterval(() => {
  if (!ac) return; aika0 = ac.currentTime; tuuliG.gain.setTargetAtTime(ready() ? .035 + .03 * Math.sin(aika0 * .23) * Math.sin(aika0 * .09) : 0, aika0, 1.5); tuuliF.frequency.setTargetAtTime(330 + 140 * Math.sin(aika0 * .17), aika0, 2);
  if (!ready() || !sound.music || !music) { seur = 0; return; } if (!seur) { seur = seurKello = aika0 + .3; }
  const d = vauhti ? 5 : 8, R = Math.random; if (aika0 > seur + 2) seur = aika0; if (aika0 > seurKello + 2) seurKello = aika0; const l = SOINNUT[music][(sointu + 3) % 4];
  if (seur < aika0 + .3) { matto(SOINNUT[music][sointu % 4], seur - aika0, d, .05); if (R() < .55) huilu(SOINNUT[music][sointu % 4][2 + (R() * 3 | 0)] + 12, seur - aika0 + 1.5 + R() * 2, 2.6 + R() * 1.6, .035); sointu++; seur += d; }
  if (seurKello < aika0 + .3) { if (vauhti || R() < .7) { const n = l[1 + (R() * 4 | 0)] + 12 + (R() < .4 ? 12 : 0); kello(n, 2.8, seurKello - aika0, .05); if (R() < .3) kello(n + 7, 2.4, seurKello - aika0 + .5, .03); } seurKello += vauhti ? .625 * (1 + (R() * 2 | 0)) : 1 + (R() * 5 | 0) * .5; }
}, 90);

// Juttelu ilman sanoja: jokaisella on oma kolmen sävelen tervehdys, ja kuusi yhteistä huudahdusta, joiden merkitys löytyy yhdessä.
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
export const savel = (i, vol = 1) => kello(67 + PENTA[i % 8], 1.6, 0, .2 * vol);
export function huuto(i, siemen = 1, vol = 1) {
  if (vol < .03) return; const aani = (n, d, at, v = .24) => { tone(hz(n), hz(n) * 1.004, d * 2, 'triangle', v * .6 * vol, at, .03, .9); tone(hz(n + 12), hz(n + 12), d * 1.4, 'sine', v * .25 * vol, at, .03); }, s = siemen >>> 0, k = 64 + s % 6;
  if (i === 0) [s >> 3, s >> 6, s >> 9].forEach((n, j) => aani(k + PENTA[n % 8], .42, j * .13));
  else if (i === 1) { aani(k, .2, 0); aani(k + 7, .2, .14); aani(k + 12, .5, .28, .3); } // tule tänne
  else if (i === 2) { tone(hz(k), hz(k + 16), .5, 'triangle', .3 * vol); aani(k + 19, .5, .45); } // vau
  else if (i === 3) { for (const [n, at] of [[12, 0], [7, .08], [4, .16]]) aani(k + n, .9, at, .16); } // kiitos
  else if (i === 4) { for (let j = 0; j < 5; j++) aani(k + (j % 2 ? 3 : 0), .11, j * .11, .26); } // apua
  else if (i === 5) { [12, 9, 12, 7, 9, 4].forEach((n, j) => aani(k + n, .1, j * .09)); } // nauru
}
