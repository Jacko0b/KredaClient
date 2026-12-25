/**
 * Co ekrany wiedzą o niewysłanych zmianach: czyje czekają w tej karcie i czy jakieś przepadły, gdy ich tablica nie była już
 * otwarta. Uzupełnia to tylko `rozmowa.ts`.
 */
import { useSyncExternalStore } from "react";
import type { PowodOdmowy } from "./lacze";
import { wspolnaWartosc } from "./wspolnaWartosc";

export interface NadawcaZmian {
  nick: string;
  maNiewyslane(): boolean;
}

export interface Utrata {
  /** Autor zmian. */
  nick: string;
  /** "serwer": odrzucił zmiany albo zabronił łączyć się ponownie. */
  powod: Exclude<PowodOdmowy, "sesja"> | "serwer";
}

const nadawcy = wspolnaWartosc<readonly NadawcaZmian[]>([]);
const utrata = wspolnaWartosc<Utrata | null>(null);

export function dodajNadawce(nadawca: NadawcaZmian) {
  nadawcy.zmien([...nadawcy.odczytaj(), nadawca]);
}

export function usunNadawce(nadawca: NadawcaZmian) {
  nadawcy.zmien(nadawcy.odczytaj().filter((inny) => inny !== nadawca));
}

/** Kilka utrat naraz daje jedno okno, więc zostaje pierwsza. */
export function zglosUtrate(nowa: Utrata) {
  if (!utrata.odczytaj()) utrata.zmien(nowa);
}

export const zapomnijUtrate = () => utrata.zmien(null);

const autorNiewyslanych = () => nadawcy.odczytaj().find((nadawca) => nadawca.maNiewyslane())?.nick ?? null;

/** Nick osoby, której zmiany czekają, albo null. Poza tablicą, bo o samym rysowaniu na niej nie powiadamia. */
export const useAutorNiewyslanych = () => useSyncExternalStore(nadawcy.sluchaj, autorNiewyslanych);

export const useUtrata = () => useSyncExternalStore(utrata.sluchaj, utrata.odczytaj);
