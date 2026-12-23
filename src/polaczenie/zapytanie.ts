/** Jedno żądanie do API. Strona i API mają jeden adres, więc wystarcza sama ścieżka. */

/** Serwer odpowiedział, ale odmówił. Brak odpowiedzi zgłasza sam fetch zwykłym błędem. */
export class Odmowa extends Error {
  readonly odpowiedz: Response;

  constructor(odpowiedz: Response) {
    super(`Serwer odmówił: ${odpowiedz.status}`);
    this.odpowiedz = odpowiedz;
  }
}

/** Wysyła żądanie, z podanymi danymi jako JSON, i zwraca tylko udaną odpowiedź. */
export async function zapytaj(metoda: string, sciezka: string, dane?: unknown): Promise<Response> {
  const tresc = dane === undefined
    ? {}
    : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(dane) };
  const odpowiedz = await fetch(sciezka, { method: metoda, ...tresc });
  if (!odpowiedz.ok) throw new Odmowa(odpowiedz);
  return odpowiedz;
}
