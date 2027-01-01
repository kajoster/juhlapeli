# Juhlapeli

Isometrinen 3D-palikkapeli, jossa juhlitaan oikean kalenterin mukaan. Osa [Pierupoikien Pelihallia](https://pierupojat.fi/).

Pelaa: https://pierupojat.fi/juhlapeli/

- **Juhlat:** 32 juhlaa eri maista. Jokaisella on oma tehtävä, tarina, isäntähahmo ja loppujuhla. Juhla aukeaa kaksi päivää ennen juhlapäivää ja on auki vielä kaksi päivää sen jälkeen.
- **Maisema:** iso usvainen saari kumpuineen ja raunioineen. Lumeen ja hiekkaan jäävät jäljet pysyvät. Saarella on kuusi kivilyhtyä, jotka syttyvät, kun kävelee viereen. Kun kaikki palavat, syttyvät revontulet ja saa 5 kolikkoa kerran päivässä.
- **Välipäivät:** aukiolla puretaan edellisen juhlan koristeita ja lähempänä valmistellaan seuraavaa. Seuraavan juhlan isäntä kertoo juhlasta ja kysyy kolme kysymystä. Näistä saa kolikoita.
- **Kauppa:** kolikoilla saa hattuja, selkävarusteita, tähtivärejä ja jälkiä. Ne ovat vain ulkonäköä.
- **Kaverit:** enintään 10 pelaajaa samoissa juhlissa. Koodi on kaksi helppoa sanaa, kuten HASSU MURSU, ja mukaan pääsee myös linkillä tai QR-koodilla. Taistelua tai kirjoittamista ei ole, juttelu käy kuudella äänellä. Koodisanat ovat tiedostossa `js/sanat.js`.
- **Puhelin:** vasen peukalo ohjaa, napit oikealla, kahdella sormella zoomaus. **Tietokone:** nuolet tai WASD, välilyönti, F (tähtihyppy), E (juhlan oma juttu), Q ja 1–6 (äänet), K (kalenteri), rulla (zoom).

## Muokkaaminen

Peli on pelkkiä staattisia tiedostoja, eikä sitä tarvitse kääntää. Kokeile omalla koneella: `python3 -m http.server`.

- `js/juhlat.js`: juhlat ja päivien laskeminen. Kuukalenterin juhlat (kuten Diwali) ovat taulukossa vuoteen 2035 asti.
- Uusi juhla on rivi `juhlat.js`:ään ja saman tunnuksen kohta näihin: `teemat.js` (ulkonäkö), `tehtavat.js` (tehtävä), `tarinat.js` (tarina) ja `tieto.js` (oppiminen). `kauppa.js` on kaupan hylly.
- `js/tehtavat.js`: säännöt tiedoston alussa. Isännän laite laskee tilan `S`, muut saavat sen kokonaisena.
- `js/main.js`: pelin kulku, ohjaus, kamera, moninpeli ja valikot. `js/nayttamo.js`: tehtävien piirtopöytä.
- `js/kuvaus.js`: kuvan kokoaminen. Maailma piirretään pieneen pikselikuvaan, ja usva, valonsäteet, hehku ja syvyysterävyys tulevat sen päälle tarkkoina.
- `js/spritet.js`: hahmot kuvataan 3D-mallista sprite-arkille (8 suuntaa, 16 asentoa). `js/maasto.js`: painuva lumi ja hiekka, laineet, maali ja lehdet. `js/ilotulitus.js`, `js/hiukkaset.js`, `js/valot.js`: tehosteet. `js/palikat.js`: mallit. `js/aanet.js`: äänet ja rauhallinen taustamusiikki, joka syntyy pelatessa.
- Tarkkuus ja tehosteet kevenevät itsestään, jos laite ei pysy perässä.
- `vendor/three.min.js` on [three.js](https://threejs.org/) 0.188, josta on mukana vain pelin käyttämät osat.

## Moninpeli

Pohjana on Pierupelin nettikoodi ja se, mitä muiden pelien ongelmista opittiin: oma hahmo liikkuu heti omalla laitteella, sijainnit kulkevat nopeaa kanavaa jossa kadonnutta pakettia ei odoteta, ja maailman tila lähetetään aina kokonaisena, joten katkos ei sotke peliä. Vieras yhdistää katkoksen jälkeen itsestään takaisin ja pisteet säilyvät. Isäntä voi jatkaa samoja juhlia, vaikka sivu latautuisi uudestaan. Kun viestit muuttuvat, kasvata `VERSIO`-numeroa tiedostossa `js/verkko.js`.

Jos suora yhteys ei aukea, `js/vara.js` kuljettaa samat viestit salattuina julkisen viestipalvelun kautta.

Muilta tullut tila siistitään (`puhdas`), koska isännän laite voi olla kenen vain.

Testit: `node test/kalenteri.mjs`, `node test/selain.js` (valikot ja moninpeli, ohje tiedoston alussa), `node test/reitti.js` (yhdistyminen, kun suora yhteys on poikki) ja `node test/botti.js` (botti pelaa joka tehtävän läpi).
