// Aja: node test/kalenteri.mjs
import assert from 'node:assert/strict';
import {dn, lahin, lahinAika, vuosi, paivina, paasiainen, JUHLAT, koska, auki, vaihe, avoimet} from '../js/juhlat.js';
const at = (id, y) => paivina(vuosi(y).find(o => o.j.id === id).a), near = (...d) => lahin(dn(...d)).j.id;
assert.equal(paivina(paasiainen(2027)), '28.3.2027'); assert.equal(paivina(paasiainen(2030)), '21.4.2030');
for (const [id, y, d] of [['juhannus', 2027, '25.6.2027'], ['aiti', 2027, '9.5.2027'], ['isa', 2027, '14.11.2027'], ['kiitos', 2027, '25.11.2027'], ['laskiainen', 2027, '7.2.2027'], ['kevatjuhla', 2027, '5.6.2027'], ['kiina', 2027, '6.2.2027'], ['kekri', 2027, '6.11.2027'], ['tomaatti', 2027, '25.8.2027']]) assert.equal(at(id, y), d, id);
assert.equal(near(2026, 12, 29), 'uusivuosi'); assert.equal(near(2026, 12, 25), 'joulu'); assert.equal(near(2027, 1, 1), 'uusivuosi'); assert.equal(near(2027, 1, 2), 'loppiainen');
assert.equal(near(2027, 6, 24), 'juhannus'); assert.equal(near(2027, 10, 31), 'halloween'); assert.equal(koska(lahin(dn(2026, 12, 29)), dn(2026, 12, 29)), '2 päivän päästä');
for (const a of ['talvi', 'kevat', 'kesa', 'syksy']) assert.equal(lahinAika(a, dn(2026, 12, 29)).j.aika, a);
for (let n = dn(2026, 1, 1); n < dn(2045, 1, 1); n++) { const o = lahin(n); assert.ok(o.l >= n && o.a - n < (n < dn(2036, 1, 1) ? 45 : 70), `${paivina(n)} ${o.j.id}`); }
const seen = new Set(); for (let n = dn(2027, 1, 1); n < dn(2028, 1, 1); n++) seen.add(lahin(n).j.id); assert.deepEqual(JUHLAT.filter(j => !seen.has(j.id)).map(j => j.id), []);
// juhla on auki 2 päivää ennen ja 2 päivää jälkeen, ja välissä on purku tai valmistelu
const jv = vuosi(2027).find(o => o.j.id === 'juhannus'); for (const [d, k] of [[-3, false], [-2, true], [0, true], [2, true], [3, false]]) assert.equal(auki(jv, (d > 0 ? jv.l : jv.a) + d), k, `juhannus ${d}`);
for (let n = dn(2026, 12, 29); n < dn(2034, 1, 1); n++) { const v = vaihe(n), a = avoimet(n); assert.equal(v.v === 'juhla', a.length > 0); assert.ok(v.o && v.seur && v.seur.a > n); if (v.v === 'purku') assert.ok(v.o.l + 2 < n); if (v.v === 'valmistelu') assert.ok(v.o.a - 2 > n && !auki(v.o, n)); }
console.log('kalenteri ok', JUHLAT.length, 'juhlaa');
