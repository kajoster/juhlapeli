# Juhlapeli

3D-palikkapeli, jossa juhlitaan aina sitä juhlaa, joka on kalenterissa lähimpänä. Osa [Pierupoikien Pelihallia](https://kajoster.github.io/pierupeli/pelihalli/).

Pelaa: https://kajoster.github.io/juhlapeli/

- **Juhlat:** 32 juhlaa eri maista ja kaikista vuodenajoista. Jokaisella on oma nähtävyys, hatut, maisema ja kerättävät tavarat. Oikean yläkulman KALENTERI näyttää lähimmän juhlan, joka vuodenajan seuraavan juhlan ja koko kuukauden. Mitä tahansa juhlaa voi juhlia heti.
- **Peli:** kerää juhlatavaroita ja vie ne keskelle hohtavaan kehään. Kun mittari täyttyy, juhlat alkavat ja kalenteriin tulee leima. Harmaat mököttäjät varastavat tavaroita, mutta pieru puhaltaa ne pois. Pierulla pääsee myös korkealle. Pään päällä leijuvat neljä palloa näyttävät, montako pierua on jäljellä.
- **Kaverit:** 1–10 pelaajaa samoissa juhlissa koodilla, linkillä tai QR-koodilla.
- **Puhelin:** vasen peukalo ohjaa, napit oikealla, muualta vetämällä kamera kääntyy. **Tietokone:** nuolet tai WASD, välilyönti, F (pieru), E (tanssi), K (kalenteri) ja hiiri.

## Muokkaaminen

Peli on pelkkiä staattisia tiedostoja, eikä sitä tarvitse kääntää. Kokeile omalla koneella: `python3 -m http.server`.

- `js/juhlat.js`: juhlat ja päivien laskeminen. Kuukalenterin juhlat (kuten Diwali) ovat taulukossa vuoteen 2035 asti.
- `js/teemat.js`: miltä juhlat näyttävät. Uusi juhla on rivi juhlat.js:ään ja saman tunnuksen teema tänne.
- `js/palikat.js`: palikat, pinnat, hahmo ja mököttäjä. `js/hiukkaset.js`: konfetti, ilotulitus ja sää. `js/aanet.js`: äänet ja musiikki.
- `js/verkko.js`: yhteydet. `js/main.js`: peli, ohjaus ja valikot.
- `vendor/three.min.js` on [three.js](https://threejs.org/) 0.188, josta on mukana vain pelin käyttämät osat.

## Moninpeli

Pohjana on Pierupelin nettikoodi ja se, mitä muiden pelien ongelmista opittiin: oma hahmo liikkuu heti omalla laitteella, sijainnit kulkevat nopeaa kanavaa jossa kadonnutta pakettia ei odoteta, ja maailman tila lähetetään aina kokonaisena, joten katkos ei sotke peliä. Vieras yhdistää katkoksen jälkeen itsestään takaisin ja pisteet säilyvät. Isäntä voi jatkaa samoja juhlia, vaikka sivu latautuisi uudestaan. Kun viestit muuttuvat, kasvata `VERSIO`-numeroa tiedostossa `js/verkko.js`.

Testit: `node test/kalenteri.mjs` ja `node test/selain.js` (ohje tiedoston alussa).
