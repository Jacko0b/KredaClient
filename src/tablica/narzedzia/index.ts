/** Spis narzędzi. Nowe narzędzie to nowy plik obok i jeden wpis tutaj. */
import { gumka } from "./gumka";
import { lapka } from "./lapka";
import { laser } from "./laser";
import type { Narzedzie, Otoczenie } from "./narzedzie";
import { olowek } from "./olowek";
import { zakreslacz } from "./zakreslacz";
import { zaznaczanie } from "./zaznaczanie";

export const narzedzia = { zaznaczanie, olowek, zakreslacz, gumka, laser, lapka } satisfies Record<
  string,
  (otoczenie: Otoczenie) => Narzedzie
>;

export type NazwaNarzedzia = keyof typeof narzedzia;

/** Narzędzia, które zostawiają kreskę i mają własny styl. */
export type NarzedzieRysowania = Extract<NazwaNarzedzia, "olowek" | "zakreslacz">;
