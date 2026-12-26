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

export type DoSerwera =
  | { typ: "kawalki"; kawalki: (NumerKawalka & { wersja: number })[] }
  | ({ typ: "punkty" } & CzescKreski)
  | { typ: "porzuc"; id: string }
  | ({ typ: "kursor" } & Punkt)
  | ({ typ: "zmiana" } & Lista);

/** Osoba obecna na tablicy. */
export interface Osoba {
  konto: number;
  nick: string;
  /** Numer koloru, ten sam we wszystkich jej kartach i u wszystkich. */
  kolor: number;
}

/** Jedna otwarta karta przeglądarki. */
export interface Obecny extends Osoba {
  karta: number;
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
  | { typ: "blad"; id?: string; powod: string }
  | ({ typ: "punkty"; karta: number } & CzescKreski)
  | { typ: "porzuc"; karta: number; id: string }
  | { typ: "nazwa"; nazwa: string }
  | { typ: "puls" } // świadczy tylko o tym, że łącze działa
  | ({ typ: "kursor"; karta: number } & Punkt)
  | { typ: "widok" }; // jeszcze go nie pokazujemy
