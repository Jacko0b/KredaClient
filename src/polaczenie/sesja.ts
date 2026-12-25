/**
 * Logowanie, założenie konta, wylogowanie i stan sesji. Klucz sesji jest w ciasteczku, którego strona nie widzi,
 * więc o tym, że sesji nie ma, dowiadujemy się tylko z odpowiedzi 401. Rozpoznaje ją to jedno miejsce.
 */
import { useSyncExternalStore } from "react";
import { Odmowa, zapytaj } from "./zapytanie";

/** "nieznana" to stan po otwarciu strony, zanim serwer na cokolwiek odpowie. */
export type Sesja = "nieznana" | "trwa" | "brak" | "wygasla";

let sesja: Sesja = "nieznana";
const sluchacze = new Set<() => void>();

function zmienSesje(nowa: Sesja) {
  sesja = nowa;
  sluchacze.forEach((powiadom) => powiadom());
}

function sluchaj(powiadom: () => void) {
  sluchacze.add(powiadom);
  return () => void sluchacze.delete(powiadom);
}

export const useSesja = (): Sesja => useSyncExternalStore(sluchaj, () => sesja);

/** Złe dane też dają 401, ale nie mówią nic o sesji, dlatego logowanie nie używa zapytajJakoOsoba. */
export async function zaloguj(nick: string, haslo: string): Promise<void> {
  await zapytaj("POST", "/api/logowanie", { nick, haslo });
  zmienSesje("trwa");
}

/** Zakłada konto z zaproszenia, od razu loguje i zwraca identyfikator tablicy, na którą wpuściło. */
export async function zalozKonto(nick: string, haslo: string, klucz: string): Promise<string> {
  const odpowiedz = await zapytaj("POST", "/api/konta", { nick, haslo, klucz });
  const tablica: string = await odpowiedz.json();
  zmienSesje("trwa");
  return tablica;
}

export async function wyloguj(): Promise<void> {
  await zapytajJakoOsoba("DELETE", "/api/logowanie");
  zmienSesje("brak");
}

/** Żądanie, które wymaga zalogowania. */
export async function zapytajJakoOsoba(
  metoda: string,
  sciezka: string,
  dane?: unknown,
  sygnal?: AbortSignal,
): Promise<Response> {
  try {
    const odpowiedz = await zapytaj(metoda, sciezka, dane, sygnal);
    if (sesja === "nieznana") zmienSesje("trwa");
    return odpowiedz;
  } catch (blad) {
    if (blad instanceof Odmowa && blad.odpowiedz.status === 401) {
      if (sesja === "nieznana") zmienSesje("brak");
      if (sesja === "trwa") zmienSesje("wygasla");
    }
    throw blad;
  }
}
