/** Kształt wiadomości rozmowy na żywo, których używa klient. Znaczenie pól opisuje PROTOKOL.md w KredaServer. */
import type { ElementZSerwera, Lista, Zmiana } from "../tablica/elementy";
import type { Punkt } from "../tablica/geometria";
import type { NumerKawalka } from "../tablica/kawalki";
import type { Kreska } from "../tablica/rodzaje/kreska";

/** Dłuższą wiadomość serwer odrzuca razem z całym połączeniem. */
export const MAKS_ROZMIAR = 64 * 1024;

/** Serwer zabronił łączyć się ponownie samemu. */
export const KOD_ODMOWY = 1008;

/** Część kreski, która jest jeszcze rysowana. */
export type CzescKreski = Omit<Kreska, "rodzaj">;

/** Część śladu lasera: punkt i przesunięcia od niego. */
export type CzescSladu = Pick<Kreska, "x" | "y"> & { przesuniecia: [dx: number, dy: number][] };

/** Fragment tablicy na ekranie jednej karty. */
export interface WidokKarty {
  x: number;
  y: number;
  szerokosc: number;
  wysokosc: number;
  /** 1 oznacza 100%. */
  przyblizenie: number;
  /** Ile milisekund temu osoba ostatnio coś zrobiła w tej karcie. */
  temu: number;
  /** Numer konta osoby, za której widokiem podąża ta karta. Nie ma go, gdy za nikim. */
  za?: number;
}

export type DoSerwera =
  | { typ: "kawalki"; kawalki: (NumerKawalka & { wersja: number })[] }
  | ({ typ: "punkty" } & CzescKreski)
  | { typ: "porzuc"; id: string }
  | ({ typ: "laser" } & CzescSladu)
  | ({ typ: "kursor" } & Punkt)
  | ({ typ: "widok" } & WidokKarty)
  | ({ typ: "zmiana" } & Lista);

/** Jedna otwarta karta przeglądarki. */
export interface Obecny {
  karta: number;
  konto: number;
  nick: string;
  /** Numer koloru, ten sam we wszystkich kartach osoby i u wszystkich. */
  kolor: number;
  /** Nie ma go, dopóki karta go nie poda. */
  widok?: WidokKarty;
}

/** Porcja kawałka: całego albo różnic od wersji, którą karta już zna. */
export interface PorcjaKawalka extends NumerKawalka {
  wersja: number;
  odNowa: boolean;
  dalej: boolean;
  elementy: ElementZSerwera[];
  usuniete: string[];
}

export interface Osoby {
  typ: "osoby";
  /** Numer tej karty. */
  ty: number;
  osoby: Obecny[];
}

export const mojNick = ({ ty, osoby }: Osoby) => osoby.find(({ karta }) => karta === ty)?.nick;

export type OdSerwera =
  | Osoby
  | ({ typ: "kawalek" } & PorcjaKawalka)
  | { typ: "zmiana"; wersja: number; zmiany: Zmiana<ElementZSerwera>[] }
  | { typ: "potwierdzenie"; id: string; wersja: number; kolejnosc?: Record<string, number> }
  | { typ: "blad"; id?: string; powod: string; zaDuza?: true }
  | ({ typ: "punkty"; karta: number } & CzescKreski)
  | { typ: "porzuc"; karta: number; id: string }
  | ({ typ: "laser"; karta: number } & CzescSladu)
  | { typ: "nazwa"; nazwa: string }
  | { typ: "puls" } // świadczy tylko o tym, że łącze działa
  | ({ typ: "widok"; karta: number } & WidokKarty)
  | ({ typ: "kursor"; karta: number } & Punkt);
