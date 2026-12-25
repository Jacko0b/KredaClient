/** Kształt wiadomości rozmowy na żywo, których używa klient. Znaczenie pól opisuje PROTOKOL.md w KredaServer. */
import type { ElementZSerwera, Lista, Zmiana } from "../tablica/elementy";
import type { NumerKawalka } from "../tablica/kawalki";
import type { Kreska } from "../tablica/rodzaje/kreska";

/** Dłuższą wiadomość serwer odrzuca razem z całym połączeniem. */
export const MAKS_ROZMIAR = 64 * 1024;

/** Serwer zabronił łączyć się ponownie samemu. */
export const KOD_ODMOWY = 1008;

/** Część kreski, która jest jeszcze rysowana. */
export type CzescKreski = Omit<Kreska, "rodzaj">;

export type DoSerwera =
  | { typ: "kawalki"; kawalki: (NumerKawalka & { wersja: number })[] }
  | ({ typ: "punkty" } & CzescKreski)
  | ({ typ: "zmiana" } & Lista);

export interface Obecny {
  karta: number;
  nick: string;
}

/** Porcja kawałka: całego albo różnic od wersji, którą karta już zna. */
export interface PorcjaKawalka extends NumerKawalka {
  wersja: number;
  odNowa: boolean;
  dalej: boolean;
  elementy: ElementZSerwera[];
  usuniete: string[];
}

export type OdSerwera =
  | { typ: "osoby"; ty: number; osoby: Obecny[] }
  | ({ typ: "kawalek" } & PorcjaKawalka)
  | { typ: "zmiana"; wersja: number; zmiany: Zmiana<ElementZSerwera>[] }
  | { typ: "potwierdzenie"; id: string; wersja: number; kolejnosc?: Record<string, number> }
  | { typ: "blad"; id?: string; powod: string }
  | ({ typ: "punkty"; karta: number } & CzescKreski)
  | { typ: "kursor" | "widok" }; // jeszcze ich nie pokazujemy
