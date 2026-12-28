/** Żądania o pliki obrazów jednej tablicy. Odpowiedzi opisuje PROTOKOL.md w KredaServer. */
import type { PlikObrazu } from "../tablica/miejsceObrazu";
import { jakoOsoba, zapytajJakoOsoba } from "./sesja";
import { adresTablicy } from "./tablice";
import { Odmowa } from "./zapytanie";

const adresObrazow = (tablica: string) => `${adresTablicy(tablica)}/obrazy`;
const adresObrazu = (tablica: string, skrot: string) => `${adresObrazow(tablica)}/${skrot}`;

export async function pobierzObraz(tablica: string, skrot: string, sygnal: AbortSignal): Promise<Blob> {
  return (await zapytajJakoOsoba("GET", adresObrazu(tablica, skrot), undefined, sygnal)).blob();
}

/**
 * Dodaje plik na tablicę, a wysyła go tylko wtedy, gdy ta osoba nie ma go jeszcze na żadnej swojej. `poPostepie` dostaje
 * procent wysłanych bajtów. Zwraca obraz do pokazania: może to być plik, który ta osoba zrobiła wcześniej z tego samego
 * oryginału w innej przeglądarce.
 */
export async function wyslijObraz(
  tablica: string,
  obraz: PlikObrazu,
  poPostepie: (procent: number) => void,
  sygnal: AbortSignal,
): Promise<PlikObrazu> {
  const znany = await uzyjZnanego(tablica, obraz, sygnal);
  if (znany === obraz.skrot) return obraz;
  if (znany) return { ...obraz, skrot: znany, plik: await pobierzObraz(tablica, znany, sygnal) };
  poPostepie(0);
  await jakoOsoba(wyslijZPostepem(adresObrazu(tablica, obraz.skrot), obraz.plik, poPostepie, sygnal));
  // Serwer wiąże z oryginałem tylko plik, do którego osoba ma dostęp, a ma go dopiero teraz.
  if (obraz.oryginal) await uzyjZnanego(tablica, obraz, sygnal);
  return obraz;
}

/** Dodaje na tablicę plik, który ta osoba już ma, i zwraca jego skrót. Null, gdy trzeba go wysłać. */
async function uzyjZnanego(tablica: string, { skrot, oryginal }: PlikObrazu, sygnal: AbortSignal): Promise<string | null> {
  try {
    return (await (await zapytajJakoOsoba("POST", adresObrazow(tablica), { skrot, oryginal }, sygnal)).json()).skrot;
  } catch (blad) {
    if (!(blad instanceof Odmowa && blad.odpowiedz.status === 404)) throw blad;
    // Bez odczytania treści przeglądarka nie kończy żądania, a ta odmowa przychodzi przy każdym nowym obrazie.
    await blad.odpowiedz.text();
    return null;
  }
}

/** `XMLHttpRequest`, bo `fetch` nie mówi, ile już wysłał. Błędy zgłasza tak samo jak `zapytaj`. */
function wyslijZPostepem(adres: string, plik: Blob, poPostepie: (procent: number) => void, sygnal: AbortSignal) {
  return new Promise<void>((przyjeto, odrzucono) => {
    const zadanie = new XMLHttpRequest();
    zadanie.open("PUT", adres);
    zadanie.upload.onprogress = ({ loaded, total }) => poPostepie(Math.floor((100 * loaded) / total));
    zadanie.onload = () => {
      const { status, responseText } = zadanie;
      if (status === 204) przyjeto();
      else odrzucono(new Odmowa(new Response(responseText, { status })));
    };
    zadanie.onerror = zadanie.onabort = () => odrzucono(new Error("Połączenie przerwane w trakcie wysyłania obrazu"));
    sygnal.addEventListener("abort", () => zadanie.abort(), { once: true });
    zadanie.send(plik);
  });
}
