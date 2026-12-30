// Kaikki äänet tehdään koodilla: pehmeitä sävyjä,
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
  // tähtihyppy: kevyt nouseva humahdus ja neljä kelloa ylöspäin, joka kerta vähän eri sävelistä
  tahti(v = 1) { const a = Math.random() * 3 | 0; tone(260, 620, .4, 'sine', .1 * v, 0, .04, .4); for (let i = 0; i < 4; i++) kello(72 + PENTA[a + i], 1.1 + i * .2, .03 + i * .07, .075 * v); },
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
