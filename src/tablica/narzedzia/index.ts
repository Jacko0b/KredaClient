/** Spis narzędzi. Nowe narzędzie to nowy plik obok i jeden wpis tutaj. */
import { gumka } from "./gumka";
import { kolo, prostokat } from "./ksztalty";
import { lapka } from "./lapka";
import { laser } from "./laser";
import type { Narzedzie, Otoczenie } from "./narzedzie";
import { olowek } from "./olowek";
import { linia, strzalka, strzalkaObustronna, strzalkaWstecz } from "./strzalki";
import { tekst } from "./tekst";
import { zakreslacz } from "./zakreslacz";
import { zaznaczanie } from "./zaznaczanie";

/** Zostawiają na tablicy element w wybranym stylu. */
const rysujace = { olowek, zakreslacz, prostokat, kolo, linia, strzalka, strzalkaWstecz, strzalkaObustronna };

export const narzedzia = { ...rysujace, zaznaczanie, gumka, laser, lapka, tekst } satisfies Record<
  string,
  (otoczenie: Otoczenie) => Narzedzie
>;

export type NazwaNarzedzia = keyof typeof narzedzia;

export type NarzedzieRysowania = keyof typeof rysujace;
