/** Spis narzędzi. Nowe narzędzie to nowy plik obok i jeden wpis tutaj. */
import { gumka } from "./gumka";
import { kolo, prostokat } from "./ksztalty";
import { lapka } from "./lapka";
import { laser } from "./laser";
import type { Narzedzie, Otoczenie } from "./narzedzie";
import { olowek } from "./olowek";
import { zakreslacz } from "./zakreslacz";
import { zaznaczanie } from "./zaznaczanie";

export const narzedzia = { zaznaczanie, olowek, zakreslacz, prostokat, kolo, gumka, laser, lapka } satisfies Record<
  string,
  (otoczenie: Otoczenie) => Narzedzie
>;

export type NazwaNarzedzia = keyof typeof narzedzia;

/** Narzędzia, które zostawiają na tablicy element w wybranym stylu. */
export type NarzedzieRysowania = Extract<NazwaNarzedzia, "olowek" | "zakreslacz" | "prostokat" | "kolo">;
