/** Sprawdza w przeglądarce plik wybrany przez osobę i przygotowuje go do wysłania: bez metadanych, z wymiarami i skrótem. */
import type { PlikObrazu } from "../tablica/miejsceObrazu";
import { bezMetadanych, rozpoznajFormat } from "./metadane";

// Te same limity ma serwer.
const NAJWIECEJ_BAJTOW = 10 * 1024 * 1024;
const NAJWIECEJ_PIKSELI = 50_000_000;

type Wada = "zaDuzy" | "zlyTyp" | "uszkodzony" | "zaDuzoPikseli";

/** Pliku nie da się dodać i nie ma po co go wysyłać. */
export class ZlyPlik extends Error {
  readonly wada: Wada;

  constructor(wada: Wada) {
    super(`Zły plik obrazu: ${wada}`);
    this.wada = wada;
  }
}

export async function przygotujObraz(wybrany: Blob): Promise<PlikObrazu> {
  if (wybrany.size > NAJWIECEJ_BAJTOW) throw new ZlyPlik("zaDuzy"); // przed odczytem, bo może to być wielki film
  const bajty = new Uint8Array(await albo(wybrany.arrayBuffer(), "uszkodzony"));
  const format = rozpoznajFormat(bajty);
  if (!format) throw new ZlyPlik("zlyTyp");
  const plik = new Blob([bezMetadanych(bajty, format)], { type: `image/${format}` });

  // Dekoder uwzględnia obrót zdjęcia i od razu pokazuje, czy plik jest cały.
  const bitmapa = await albo(createImageBitmap(plik), "uszkodzony");
  const { width: szerokosc, height: wysokosc } = bitmapa;
  bitmapa.close();
  if (szerokosc * wysokosc > NAJWIECEJ_PIKSELI) throw new ZlyPlik("zaDuzoPikseli");
  return { plik, szerokosc, wysokosc, skrot: await skrotPliku(plik) };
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
