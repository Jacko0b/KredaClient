/** Żądania o tablice zalogowanej osoby. Kształt odpowiedzi opisuje PROTOKOL.md w KredaServer. */
import type { ZostawionyWidok } from "../tablica/widok";
import { zapytajJakoOsoba } from "./sesja";

export type Rola = "wlasciciel" | "czlonek";

export interface WpisListy {
  id: string;
  nazwa: string;
  rola: Rola;
  /** Czas UTC w zapisie ISO 8601. */
  utworzono: string;
  /** Kiedy pytająca osoba ostatnio używała tablicy, w tym samym zapisie. Brak, gdy jeszcze na niej nie była. */
  uzyto?: string;
}

export interface MojeTablice {
  nick: string;
  tablice: WpisListy[];
}

/** Zwraca nick zalogowanej osoby i jej tablice od ostatnio przez nią używanej. */
export async function pobierzMojeTablice(): Promise<MojeTablice> {
  return (await zapytajJakoOsoba("GET", "/api/tablice")).json();
}

/** Zwraca nazwę tak, jak zapisał ją serwer. Koniec `sygnal` przerywa czekanie na odpowiedź. */
export async function zapiszNazweTablicy(id: string, nazwa: string, sygnal: AbortSignal): Promise<string> {
  return (await (await zapytajJakoOsoba("PATCH", adresTablicy(id), { nazwa }, sygnal)).json()).nazwa;
}

/** Tworzy pustą tablicę i zwraca jej identyfikator. */
export async function utworzTablice(): Promise<string> {
  return (await zapytajJakoOsoba("POST", "/api/tablice")).json();
}

/** Początek adresu wszystkich żądań o jedną tablicę. */
export const adresTablicy = (id: string) => `/api/tablice/${encodeURIComponent(id)}`;

export interface OpisTablicy {
  nazwa: string;
  rola: Rola;
  /** Osoba, która o nią zapytała. */
  nick: string;
  /** Gdzie ta osoba ją zostawiła. Brak, gdy jeszcze na niej nie była. */
  ostatniWidok?: ZostawionyWidok;
}

/** Koniec `sygnal` przerywa czekanie na odpowiedź. */
export async function pobierzTablice(id: string, sygnal?: AbortSignal): Promise<OpisTablicy> {
  return (await zapytajJakoOsoba("GET", adresTablicy(id), undefined, sygnal)).json();
}
