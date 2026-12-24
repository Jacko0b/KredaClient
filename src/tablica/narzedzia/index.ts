/** Spis narzędzi. Nowe narzędzie to nowy plik obok i jeden wpis tutaj. */
import { gumka } from "./gumka";
import { lapka } from "./lapka";
import type { Narzedzie, Otoczenie } from "./narzedzie";
import { olowek } from "./olowek";

export const narzedzia = { olowek, gumka, lapka } satisfies Record<string, (otoczenie: Otoczenie) => Narzedzie>;

export type NazwaNarzedzia = keyof typeof narzedzia;
