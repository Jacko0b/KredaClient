/**
 * Przygotowuje plik wybrany przez osobę do wysłania: zdjęcie zmniejsza, a z każdego obrazu usuwa dane o nim, w tym miejsce
 * zrobienia. Podaje też wymiary i skrót gotowego pliku, a przy zmniejszonym także skrót oryginału.
 */
import type { PlikObrazu } from "../tablica/miejsceObrazu";
import { bezMetadanych, rozpoznajFormat, type Format } from "./metadane";
import { zmniejszony } from "./zmniejszanie";

const NAJDLUZSZY_BOK = 2560;
/** Ten sam limit ma serwer. */
const NAJWIECEJ_BAJTOW = 10 * 1024 * 1024;
/** Tyle pierwszych bajtów wystarcza, żeby rozpoznać format. */
const POCZATEK_PLIKU = 12;

type Wada = "zaDuzy" | "zlyTyp" | "uszkodzony";

/** Pliku nie da się dodać i nie ma po co go wysyłać. */
export class ZlyPlik extends Error {
  readonly wada: Wada;

  constructor(wada: Wada) {
    super(`Zły plik obrazu: ${wada}`);
    this.wada = wada;
  }
}

export async function przygotujObraz(wybrany: Blob): Promise<PlikObrazu> {
  // Sam początek, bo wybrany może być wielki film.
  const format = rozpoznajFormat(await albo(bajtyPliku(wybrany.slice(0, POCZATEK_PLIKU)), "uszkodzony"));
  if (!format) throw new ZlyPlik("zlyTyp");
  const gotowy = await albo(doWyslania(wybrany, format), "uszkodzony");
  if (gotowy.plik.size > NAJWIECEJ_BAJTOW) throw new ZlyPlik("zaDuzy");
  return { ...gotowy, skrot: await skrotPliku(gotowy.plik) };
}

/**
 * Obraz, który mieści się w limicie boku, nie jest zapisywany od nowa, więc nie traci jakości. GIF też nie, bo straciłby
 * animację.
 */
async function doWyslania(wybrany: Blob, format: Format) {
  // Dekoder uwzględnia obrót zdjęcia i od razu pokazuje, czy plik da się odczytać.
  const bitmapa = await createImageBitmap(wybrany);
  try {
    const skala = format === "gif" ? 1 : Math.min(1, NAJDLUZSZY_BOK / Math.max(bitmapa.width, bitmapa.height));
    const szerokosc = Math.max(1, Math.round(bitmapa.width * skala));
    const wysokosc = Math.max(1, Math.round(bitmapa.height * skala));
    const typ = `image/${format}`;
    if (skala < 1) {
      const plik = await zmniejszony({ bitmapa, szerokosc, wysokosc, typ });
      return { plik, szerokosc, wysokosc, oryginal: await skrotPliku(wybrany) };
    }
    const plik = new Blob([bezMetadanych(await bajtyPliku(wybrany), format)], { type: typ });
    return { plik, szerokosc, wysokosc };
  } finally {
    bitmapa.close();
  }
}

async function bajtyPliku(plik: Blob): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await plik.arrayBuffer());
}

async function albo<T>(praca: Promise<T>, wada: Wada): Promise<T> {
  try {
    return await praca;
  } catch {
    throw new ZlyPlik(wada);
  }
}

async function skrotPliku(plik: Blob): Promise<string> {
  const skrot = await crypto.subtle.digest("SHA-256", await plik.arrayBuffer());
  return [...new Uint8Array(skrot)].map((bajt) => bajt.toString(16).padStart(2, "0")).join("");
}
