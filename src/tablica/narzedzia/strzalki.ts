/** Linia i strzałki: przeciągnięcie prowadzi je od miejsca naciśnięcia do wskaźnika, z Shiftem w kierunku co 45 stopni. */
import { wyprostowany } from "../geometria";
import { strzalkaMiedzy, type Groty } from "../rodzaje/strzalka";
import type { Otoczenie } from "./narzedzie";
import { rozciaganie } from "./rozciaganie";

export const linia = (otoczenie: Otoczenie) => rysowanieStrzalki(otoczenie, "brak");
export const strzalka = (otoczenie: Otoczenie) => rysowanieStrzalki(otoczenie, "koniec");
export const strzalkaWstecz = (otoczenie: Otoczenie) => rysowanieStrzalki(otoczenie, "poczatek");
export const strzalkaObustronna = (otoczenie: Otoczenie) => rysowanieStrzalki(otoczenie, "oba");

function rysowanieStrzalki(otoczenie: Otoczenie, groty: Groty) {
  return rozciaganie(otoczenie, (id, poczatek, wskaznik) => {
    const koniec = wskaznik.shift ? wyprostowany(poczatek, wskaznik) : wskaznik;
    return strzalkaMiedzy(id, groty, otoczenie.styl, poczatek, koniec);
  });
}
