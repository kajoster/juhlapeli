// Juhlakalenteri: mitä juhlitaan ja milloin. Ei piirrä mitään, joten tämän voi testata yksinään (test/kalenteri.mjs).
// Päivät lasketaan päivänumeroina (vuorokausia vuodesta 1970), jolloin kellonajat ja kesäaika eivät sotke.
export const VUODENAJAT = {talvi: 'Talvijuhlat', kevat: 'Kevätjuhlat', kesa: 'Kesäjuhlat', syksy: 'Syksyjuhlat'};
export const KUUT = ['tammikuu', 'helmikuu', 'maaliskuu', 'huhtikuu', 'toukokuu', 'kesäkuu', 'heinäkuu', 'elokuu', 'syyskuu', 'lokakuu', 'marraskuu', 'joulukuu'];
export const dn = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
export const ymd = n => { const d = new Date(n * 864e5); return {y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), wd: d.getUTCDay()}; };
export const tanaan = (now = new Date()) => dn(now.getFullYear(), now.getMonth() + 1, now.getDate());
const wd = n => ymd(n).wd; // 0 = sunnuntai
const from = (n, day) => n + (day - wd(n) + 7) % 7; // ensimmäinen haluttu viikonpäivä päivästä n eteenpäin
export function paasiainen(y) { // läntinen pääsiäissunnuntai
  const a = y % 19, b = y / 100 | 0, c = y % 100, d = b >> 2, e = b % 4, g = (8 * b + 13) / 25 | 0, h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = (a + 11 * h + 22 * l) / 451 | 0, q = h + l - 7 * m + 114;
  return dn(y, q / 31 | 0, q % 31 + 1);
}
// Kuukalenterin juhlat vaihtavat päivää joka vuosi, joten ne ovat taulukossa: [kuukausi, päivä] vuosille 2026–2035 (lähde: Python-kirjasto holidays 0.111).
const KUU = {
  kiina: [[2, 17], [2, 6], [1, 26], [2, 13], [2, 3], [1, 23], [2, 11], [1, 31], [2, 19], [2, 8]],
  kuujuhla: [[9, 25], [9, 15], [10, 3], [9, 22], [9, 12], [10, 1], [9, 19], [9, 8], [9, 27], [9, 16]],
  diwali: [[11, 8], [10, 29], [10, 17], [11, 5], [10, 26], [11, 14], [11, 2], [10, 22], [11, 10], [10, 30]],
  holi: [[3, 4], [3, 22], [3, 11], [3, 1], [3, 20], [3, 9], [3, 27], [3, 16], [3, 5], [3, 24]],
  lohikaarme: [[6, 19], [6, 9], [5, 28], [6, 16], [6, 5], [6, 24], [6, 12], [6, 1], [6, 20], [6, 10]]
};
const kuu = id => y => { const p = KUU[id][y - 2026]; return p && dn(y, ...p); };
const E = d => y => paasiainen(y) + d, F = (m, d) => y => dn(y, m, d);
// [tunnus, nimi, maa, vuodenaika, alkupäivä, kesto päivinä, kerättävä esine (mitä kerätään), tietoa]
export const JUHLAT = [
  ['loppiainen', 'Kolmen kuninkaan juhla', 'Espanja', 'talvi', F(1, 6), 1, 'kruunuja', 'Loppiaisena Espanjan lapset saavat lahjat kolmelta kuninkaalta. Kuninkaat heittelevät paraatissa karkkia.'],
  ['kiina', 'Kiinalainen uusivuosi', 'Kiina', 'talvi', kuu('kiina'), 3, 'punaisia kuoria', 'Vuosi alkaa uudesta kuusta. Lohikäärme tanssii kadulla, ja lapset saavat rahaa punaisissa kuorissa.'],
  ['ystava', 'Ystävänpäivä', 'Suomi ja muu maailma', 'talvi', F(2, 14), 1, 'sydämiä', 'Suomessa muistetaan kaikkia kavereita, monessa muussa maassa vain rakastettua.'],
  ['karnevaali', 'Rion karnevaali', 'Brasilia', 'talvi', E(-51), 2, 'sulkia', 'Maailman suurin karnevaali. Sambakoulut tanssivat jättimäisissä sulkapuvuissa.'],
  ['laskiainen', 'Laskiainen', 'Suomi', 'talvi', E(-49), 3, 'laskiaispullia', 'Laskiaisena lasketaan mäkeä ja syödään pullia. Hilloa vai mantelimassaa?'],
  ['holi', 'Holi', 'Intia', 'kevat', kuu('holi'), 1, 'värijauheita', 'Värien juhla: kaikki heittelevät toistensa päälle kirkkaita jauheita ja kevät alkaa.'],
  ['patrik', 'Pyhän Patrikin päivä', 'Irlanti', 'kevat', F(3, 17), 1, 'kolikoita', 'Kaikki pukeutuvat vihreään. Tarinan mukaan sateenkaaren päässä on tontun kultapata.'],
  ['hanami', 'Hanami', 'Japani', 'kevat', F(4, 1), 1, 'riisipalloja', 'Kun kirsikkapuut kukkivat, japanilaiset menevät niiden alle eväsretkelle. Päivä vaihtelee säiden mukaan.'],
  ['paasiainen', 'Pääsiäinen', 'Suomi ja muu maailma', 'kevat', E(-2), 4, 'pääsiäismunia', 'Virpojat, mämmi ja suklaamunat. Päivä riippuu kevään täydestäkuusta.'],
  ['songkran', 'Songkran', 'Thaimaa', 'kevat', F(4, 13), 3, 'vesiämpäreitä', 'Thaimaan uusivuosi on maailman suurin vesisota. Kukaan ei selviä kuivana!'],
  ['vappu', 'Vappu', 'Suomi', 'kevat', F(4, 30), 2, 'ilmapalloja', 'Simaa, munkkeja, serpentiiniä ja valkolakkeja. Vappuaattona lakitetaan myös Havis Amanda.'],
  ['aiti', 'Äitienpäivä', 'Suomi', 'kevat', y => from(dn(y, 5, 8), 0), 1, 'kukkia', 'Toukokuun toinen sunnuntai: kakkua, kortteja ja valkovuokkoja äidille.'],
  ['kevatjuhla', 'Koulun kevätjuhla', 'Suomi', 'kevat', y => from(dn(y, 5, 30), 6), 1, 'todistuksia', 'Suvivirsi, todistukset ja sitten LOMA! Tarkka päivä vaihtelee kouluittain.'],
  ['lohikaarme', 'Lohikäärme\u00advenejuhla', 'Kiina', 'kesa', kuu('lohikaarme'), 1, 'meloja', 'Pitkät lohikäärmeveneet kisaavat rummun tahtiin, ja syödään riisinyyttejä.'],
  ['juhannus', 'Juhannus', 'Suomi', 'kesa', y => from(dn(y, 6, 19), 5), 2, 'halkoja', 'Keskikesän juhla: kokko palaa rannalla, eikä aurinko malta laskea ollenkaan.'],
  ['heina4', 'Itsenäisyyspäivä', 'Yhdysvallat', 'kesa', F(7, 4), 1, 'hampurilaisia', 'Heinäkuun neljäntenä grillataan ja ammutaan iltataivaalle valtavat ilotulitukset.'],
  ['tanabata', 'Tanabata', 'Japani', 'kesa', F(7, 7), 1, 'toivelappuja', 'Tähtien juhla: toiveet kirjoitetaan paperilapuille ja ripustetaan bambuun.'],
  ['ranska', 'Ranskan kansallispäivä', 'Ranska', 'kesa', F(7, 14), 1, 'patonkeja', 'Bastiljin päivänä Pariisissa on paraati ja Eiffel-tornin ilotulitus.'],
  ['rapu', 'Rapujuhlat', 'Suomi ja Ruotsi', 'kesa', F(7, 21), 1, 'rapuja', 'Ravustus alkaa Suomessa 21. heinäkuuta. Hassut hatut päähän ja laulamaan!'],
  ['tomaatti', 'La Tomatina', 'Espanja', 'kesa', y => from(dn(y, 8, 25), 3), 1, 'tomaatteja', 'Buñolin kylässä heitellään elokuun viimeisenä keskiviikkona tuhansia kiloja tomaatteja.'],
  ['venetsia', 'Venetsialaiset', 'Suomi', 'kesa', y => from(dn(y, 8, 25), 6), 1, 'lyhtyjä', 'Kesän viimeiset mökkijuhlat: lyhtyjä, tulia ja valoja veden äärellä.'],
  ['kuujuhla', 'Keskisyksyn juhla', 'Kiina', 'syksy', kuu('kuujuhla'), 1, 'kuukakkuja', 'Täydenkuun juhla. Syödään kuukakkuja ja etsitään kuusta jänistä.'],
  ['halloween', 'Halloween', 'Irlanti ja Yhdysvallat', 'syksy', F(10, 31), 1, 'karkkeja', 'Karkki vai kepponen? Ensimmäiset lyhdyt kaiverrettiin Irlannissa nauriista.'],
  ['kuolleet', 'Kuolleiden päivä', 'Meksiko', 'syksy', F(11, 1), 2, 'samettikukkia', 'Iloinen muistojuhla: samettikukat näyttävät tietä, ja sokerikallot hymyilevät.'],
  ['kekri', 'Kekri', 'Suomi', 'syksy', y => from(dn(y, 10, 31), 6), 1, 'nauriita', 'Vanha suomalainen sadonkorjuun juhla. Kekripukki kiersi talosta taloon ja vaati tarjottavaa.'],
  ['diwali', 'Diwali', 'Intia', 'syksy', kuu('diwali'), 3, 'öljylamppuja', 'Valojen juhla: pihat täyttyvät pienistä lampuista ja kirkkaista kuvioista.'],
  ['isa', 'Isänpäivä', 'Suomi', 'syksy', y => from(dn(y, 11, 8), 0), 1, 'solmioita', 'Marraskuun toinen sunnuntai: aamupala sänkyyn ja maailman parhaan isän palkinto.'],
  ['kiitos', 'Kiitospäivä', 'Yhdysvallat', 'syksy', y => from(dn(y, 11, 22), 4), 1, 'piirakoita', 'Marraskuun neljäntenä torstaina syödään kalkkunaa ja kurpitsapiirakkaa koko suvun voimin.'],
  ['itsenaisyys', 'Itsenäisyyspäivä', 'Suomi', 'talvi', F(12, 6), 1, 'kynttilöitä', 'Suomi itsenäistyi 1917. Illalla ikkunalle sytytetään kaksi kynttilää.'],
  ['lucia', 'Lucian päivä', 'Ruotsi ja Suomi', 'talvi', F(12, 13), 1, 'lussepullia', 'Lucia-neito kulkee pimeässä kynttiläkruunu päässä ja tuo valon.'],
  ['joulu', 'Joulu', 'Suomi ja muu maailma', 'talvi', F(12, 24), 3, 'lahjoja', 'Joulupukki asuu Korvatunturilla, ja suomalaisille lahjat tulevat jo aattona.'],
  ['uusivuosi', 'Uusivuosi', 'koko maailma', 'talvi', F(12, 31), 2, 'raketteja', 'Vuosi vaihtuu! Tehdään lupauksia, valetaan tinaa ja katsotaan ilotulitusta.']
].map(([id, nimi, maa, aika, alku, kesto, esine, tieto]) => ({id, nimi, maa, aika, alku, kesto, esine, tieto}));
export const juhla = id => JUHLAT.find(j => j.id === id);
// Vuoden juhlat järjestyksessä: {j, a: alkupäivä, l: viimeinen päivä}
const muisti = new Map();
export function vuosi(y) {
  if (!muisti.has(y)) muisti.set(y, JUHLAT.map(j => ({j, a: j.alku(y)})).filter(o => o.a !== undefined).map(o => ({...o, l: o.a + o.j.kesto - 1})).sort((p, q) => p.a - q.a));
  return muisti.get(y);
}
export function tulevat(n = tanaan()) { const y = ymd(n).y; return [...vuosi(y - 1), ...vuosi(y), ...vuosi(y + 1)].filter(o => o.l >= n); }
// Lähin juhla: jos jokin on juuri menossa, viimeksi alkanut niistä, muuten seuraavaksi alkava.
export function lahin(n = tanaan()) { const t = tulevat(n), nyt = t.filter(o => o.a <= n); return nyt.length ? nyt.reduce((p, q) => q.a >= p.a ? q : p) : t[0]; }
export const lahinAika = (aika, n = tanaan()) => { const t = tulevat(n).filter(o => o.j.aika === aika), nyt = t.filter(o => o.a <= n); return nyt.at(-1) || t[0]; };
export const paivina = (a, l = a) => { const p = ymd(a), q = ymd(l); return a === l ? `${p.d}.${p.m}.${p.y}` : p.m === q.m ? `${p.d}.–${q.d}.${q.m}.${q.y}` : `${p.d}.${p.m}.–${q.d}.${q.m}.${q.y}`; };
export const koska = (o, n = tanaan()) => o.a <= n ? (o.l >= n ? 'Juuri nyt!' : 'Meni jo') : o.a - n === 1 ? 'Huomenna!' : `${o.a - n} päivän päästä`;

// Juhla on auki pelattavaksi kaksi päivää ennen alkuaan ja kaksi päivää loppunsa jälkeen. Muina päivinä ollaan yhteisellä aukiolla:
// ensin puretaan edellisten juhlien koristeet, ja viimeiset päivät (enintään viisi) valmistellaan seuraavia.
export const ENNEN = 2, JALKEEN = 2;
const kaikkiJ = n => { const y = ymd(n).y; return [...vuosi(y - 1), ...vuosi(y), ...vuosi(y + 1)]; };
export const auki = (o, n = tanaan()) => n >= o.a - ENNEN && n <= o.l + JALKEEN;
export const avoimet = (n = tanaan()) => kaikkiJ(n).filter(o => auki(o, n)).sort((p, q) => etaisyys(p, n) - etaisyys(q, n) || q.a - p.a);
const etaisyys = (o, n) => o.a > n ? o.a - n : o.l < n ? (n - o.l) + .5 : 0; // käynnissä oleva ensin, sitten lähin
export function vaihe(n = tanaan()) { // {v: 'juhla' | 'purku' | 'valmistelu', o: juhla jonka näköinen paikka on, ed, seur}
  const k = kaikkiJ(n), ed = k.filter(o => o.l + JALKEEN < n).sort((p, q) => q.l - p.l)[0], seur = k.filter(o => o.a > n).sort((p, q) => p.a - q.a)[0], nyt = avoimet(n)[0]; if (nyt) return {v: 'juhla', o: nyt, ed, seur};
  const alku = ed.l + JALKEEN + 1, loppu = seur.a - ENNEN, v = Math.min(5, Math.ceil((loppu - alku) / 2)); return loppu - n <= v ? {v: 'valmistelu', o: seur, ed, seur} : {v: 'purku', o: ed, ed, seur};
}
