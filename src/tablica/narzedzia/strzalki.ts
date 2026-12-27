/**
 * Linia i strzałki: przeciągnięcie prowadzi je od miejsca naciśnięcia do wskaźnika, z Shiftem w kierunku co 45 stopni.
 * Koniec blisko obrysu kształtu przypina się do niego.
 */
import { wyprostowany, type Punkt } from "../geometria";
import { NAJMNIEJSZY_BOK, promienLapania } from "../promienie";
import { przyciagniety } from "../przypiecia";
import { strzalkaMiedzy, type Groty } from "../rodzaje/strzalka";
import type { Otoczenie, PunktWskaznika } from "./narzedzie";
import { rozciaganie } from "./rozciaganie";

export const linia = (otoczenie: Otoczenie) => rysowanieStrzalki(otoczenie, "brak");
export const strzalka = (otoczenie: Otoczenie) => rysowanieStrzalki(otoczenie, "koniec");
export const strzalkaWstecz = (otoczenie: Otoczenie) => rysowanieStrzalki(otoczenie, "poczatek");
export const strzalkaObustronna = (otoczenie: Otoczenie) => rysowanieStrzalki(otoczenie, "oba");

function rysowanieStrzalki(otoczenie: Otoczenie, groty: Groty) {
  const przyObrysie = (punkt: PunktWskaznika, drugiKoniec: Punkt) =>
    przyciagniety(punkt, drugiKoniec, {
      trafione: otoczenie.trafione,
      zasieg: otoczenie.dlugoscNaTablicy(promienLapania(punkt)),
      najmniejszy: otoczenie.dlugoscNaTablicy(NAJMNIEJSZY_BOK),
    });

  return rozciaganie(otoczenie, (id, nacisniety, wskaznik) => {
    const poczatek = przyObrysie(nacisniety, wskaznik);
    const koniec = wskaznik.shift
      ? { punkt: wyprostowany(poczatek.punkt, wskaznik) }
      : przyObrysie(wskaznik, poczatek.punkt);
    return strzalkaMiedzy(id, groty, otoczenie.styl, poczatek.punkt, koniec.punkt, {
      poczatek: poczatek.przypiecie, koniec: koniec.przypiecie,
    });
  });
}
