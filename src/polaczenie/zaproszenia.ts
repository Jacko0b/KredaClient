/** Żądania o zaproszenia i członków tablicy. Kształt odpowiedzi opisuje PROTOKOL.md w KredaServer. */
import { zapytajJakoOsoba } from "./sesja";
import { adresTablicy, type Rola } from "./tablice";

export interface Zaproszenie {
  id: number;
  miejsca: number;
  wolne: number;
  /** Czas UTC w zapisie ISO 8601. */
  wygasa: string;
}

export interface Czlonek {
  id: number;
  nick: string;
  rola: Rola;
}

/** Link, który da się pokazać tylko zaraz po utworzeniu: serwer nie pamięta klucza. */
export interface NowyLink {
  idZaproszenia: number;
  link: string;
}

/** Zwraca czynne zaproszenia od najnowszego i członków, z właścicielem na początku. */
export async function pobierzDostep(tablica: string): Promise<{ zaproszenia: Zaproszenie[]; czlonkowie: Czlonek[] }> {
  const pobierz = async (co: string) => (await zapytajJakoOsoba("GET", `${adresTablicy(tablica)}/${co}`)).json();
  const [zaproszenia, czlonkowie] = await Promise.all([pobierz("zaproszenia"), pobierz("czlonkowie")]);
  return { zaproszenia, czlonkowie };
}

export async function utworzLink(tablica: string, osoby: number): Promise<NowyLink> {
  const odpowiedz = await zapytajJakoOsoba("POST", `${adresTablicy(tablica)}/zaproszenia`, { osoby });
  const { id, klucz } = await odpowiedz.json();
  return { idZaproszenia: id, link: `${location.origin}/zaproszenie#${klucz}` };
}

export async function cofnijZaproszenie(tablica: string, id: number): Promise<void> {
  await zapytajJakoOsoba("DELETE", `${adresTablicy(tablica)}/zaproszenia/${id}`);
}

export async function usunCzlonka(tablica: string, id: number): Promise<void> {
  await zapytajJakoOsoba("DELETE", `${adresTablicy(tablica)}/czlonkowie/${id}`);
}

/** Wpuszcza zalogowaną osobę na tablicę z zaproszenia i zwraca identyfikator tablicy. */
export async function dolacz(klucz: string): Promise<string> {
  return (await zapytajJakoOsoba("POST", "/api/dolaczenie", { klucz })).json();
}
