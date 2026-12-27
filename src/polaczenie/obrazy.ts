/** Żądania o pliki obrazów jednej tablicy. Odpowiedzi opisuje PROTOKOL.md w KredaServer. */
import type { PlikObrazu } from "../tablica/miejsceObrazu";
import { jakoOsoba, zapytajJakoOsoba } from "./sesja";
import { adresTablicy } from "./tablice";
import { kodOdmowy, Odmowa } from "./zapytanie";

const adresObrazu = (tablica: string, skrot: string) => `${adresTablicy(tablica)}/obrazy/${skrot}`;

export async function pobierzObraz(tablica: string, skrot: string, sygnal: AbortSignal): Promise<Blob> {
  return (await zapytajJakoOsoba("GET", adresObrazu(tablica, skrot), undefined, sygnal)).blob();
}

/** Wysyła plik, chyba że tablica już go ma. `poPostepie` dostaje procent wysłanych bajtów. */
export async function wyslijObraz(
  tablica: string,
  { skrot, plik }: PlikObrazu,
  poPostepie: (procent: number) => void,
  sygnal: AbortSignal,
): Promise<void> {
  const adres = adresObrazu(tablica, skrot);
  if (await jestNaTablicy(adres, sygnal)) return;
  poPostepie(0);
  await jakoOsoba(wyslijZPostepem(adres, plik, poPostepie, sygnal));
}

async function jestNaTablicy(adres: string, sygnal: AbortSignal): Promise<boolean> {
  try {
    await zapytajJakoOsoba("HEAD", adres, undefined, sygnal);
    return true;
  } catch (blad) {
    if (kodOdmowy(blad) === 404) return false;
    throw blad;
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
