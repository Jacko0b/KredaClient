/** Jedno żądanie do API. Strona i API mają jeden adres, więc wystarcza sama ścieżka. */

/** Serwer odpowiedział, ale odmówił. Brak odpowiedzi zgłasza sam fetch zwykłym błędem. */
export class Odmowa extends Error {
  readonly odpowiedz: Response;

  constructor(odpowiedz: Response) {
    super(`Serwer odmówił: ${odpowiedz.status}`);
    this.odpowiedz = odpowiedz;
  }
}

export function kodOdmowy(blad: unknown): number | null {
  return blad instanceof Odmowa ? blad.odpowiedz.status : null;
}

/** Zdanie dla użytkownika o błędzie, którego ekran nie umie nazwać dokładniej. */
export function opisAwarii(blad: unknown): string {
  return blad instanceof Odmowa
    ? "Coś poszło nie tak. Spróbuj ponownie."
    : "Brak połączenia z serwerem. Spróbuj ponownie.";
}

/** Wysyła żądanie, z podanymi danymi jako JSON, i zwraca tylko udaną odpowiedź. Koniec `sygnal` przerywa żądanie. */
export async function zapytaj(
  metoda: string,
  sciezka: string,
  dane?: unknown,
  sygnal?: AbortSignal,
): Promise<Response> {
  const tresc = dane === undefined
    ? {}
    : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(dane) };
  const odpowiedz = await fetch(sciezka, { method: metoda, signal: sygnal, ...tresc });
  if (!odpowiedz.ok) throw new Odmowa(odpowiedz);
  return odpowiedz;
}
