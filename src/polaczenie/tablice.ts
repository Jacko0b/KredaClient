/** Żądania o tablice zalogowanej osoby. Kształt odpowiedzi opisuje PROTOKOL.md w KredaServer. */
import { zapytajJakoOsoba } from "./sesja";

export type Rola = "wlasciciel" | "czlonek";

export interface WpisListy {
  id: string;
  nazwa: string;
  rola: Rola;
  /** Czas UTC w zapisie ISO 8601. */
  utworzono: string;
}

export interface MojeTablice {
  nick: string;
  tablice: WpisListy[];
}

/** Zwraca nick zalogowanej osoby i jej tablice od najnowszej. */
export async function pobierzMojeTablice(): Promise<MojeTablice> {
  return (await zapytajJakoOsoba("GET", "/api/tablice")).json();
}

/** Tworzy pustą tablicę i zwraca jej identyfikator. */
export async function utworzTablice(): Promise<string> {
  return (await zapytajJakoOsoba("POST", "/api/tablice")).json();
}

export async function pobierzTablice(id: string): Promise<{ nazwa: string; rola: Rola }> {
  return (await zapytajJakoOsoba("GET", `/api/tablice/${encodeURIComponent(id)}`)).json();
}
