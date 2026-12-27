/**
 * Logowanie, założenie konta, wylogowanie i stan sesji. Klucz sesji jest w ciasteczku, którego strona nie widzi,
 * więc o tym, że sesji nie ma, dowiadujemy się tylko z odpowiedzi 401. Rozpoznaje ją to jedno miejsce.
 */
import { useSyncExternalStore } from "react";
import { wspolnaWartosc } from "./wspolnaWartosc";
import { Odmowa, zapytaj } from "./zapytanie";

/** "nieznana" to stan po otwarciu strony, zanim serwer na cokolwiek odpowie. */
export type Sesja = "nieznana" | "trwa" | "brak" | "wygasla";

const sesja = wspolnaWartosc<Sesja>("nieznana");

export const useSesja = (): Sesja => useSyncExternalStore(sesja.sluchaj, sesja.odczytaj);

/** Wywołuje `zrob` raz, przy najbliższym zalogowaniu w tej karcie. */
export function poZalogowaniu(zrob: () => void) {
  const przestan = sesja.sluchaj(() => {
    if (sesja.odczytaj() !== "trwa") return;
    przestan();
    zrob();
  });
}

/** Złe dane też dają 401, ale nie mówią nic o sesji, dlatego logowanie nie używa zapytajJakoOsoba. */
export async function zaloguj(nick: string, haslo: string): Promise<void> {
  await zapytaj("POST", "/api/logowanie", { nick, haslo });
  sesja.zmien("trwa");
}

/** Zakłada konto z zaproszenia, od razu loguje i zwraca identyfikator tablicy, na którą wpuściło. */
export async function zalozKonto(nick: string, haslo: string, klucz: string): Promise<string> {
  const odpowiedz = await zapytaj("POST", "/api/konta", { nick, haslo, klucz });
  const tablica: string = await odpowiedz.json();
  sesja.zmien("trwa");
  return tablica;
}

export async function wyloguj(): Promise<void> {
  await zapytajJakoOsoba("DELETE", "/api/logowanie");
  sesja.zmien("brak");
}

/** Żądanie, które wymaga zalogowania. */
export function zapytajJakoOsoba(
  metoda: string,
  sciezka: string,
  dane?: unknown,
  sygnal?: AbortSignal,
): Promise<Response> {
  return jakoOsoba(zapytaj(metoda, sciezka, dane, sygnal));
}

/** Dowolne wysłane już żądanie, które wymaga zalogowania i odmowę zgłasza jako `Odmowa`. */
export async function jakoOsoba<T>(zadanie: Promise<T>): Promise<T> {
  try {
    const wynik = await zadanie;
    if (sesja.odczytaj() === "nieznana") sesja.zmien("trwa");
    return wynik;
  } catch (blad) {
    if (blad instanceof Odmowa && blad.odpowiedz.status === 401) {
      if (sesja.odczytaj() === "nieznana") sesja.zmien("brak");
      if (sesja.odczytaj() === "trwa") sesja.zmien("wygasla");
    }
    throw blad;
  }
}
