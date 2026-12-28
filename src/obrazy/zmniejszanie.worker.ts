/**
 * Zapisuje zdekodowany obraz od nowa w mniejszym rozmiarze. Działa poza wątkiem strony, bo przeliczanie pikseli dużego
 * zdjęcia zatrzymałoby na chwilę rysowanie.
 */
import type { Zmniejszenie } from "./zmniejszanie";

/** Dla JPEG i WebP. */
const JAKOSC = 0.9;

// Płótno zapisuje same piksele, już obrócone, więc w nowym pliku nie ma danych o zdjęciu. Przezroczystość zostaje.
self.onmessage = ({ data: { bitmapa, szerokosc, wysokosc, typ } }: MessageEvent<Zmniejszenie>) => {
  const plotno = new OffscreenCanvas(szerokosc, wysokosc);
  const rysunek = plotno.getContext("2d")!;
  rysunek.imageSmoothingQuality = "high";
  rysunek.drawImage(bitmapa, 0, 0, szerokosc, wysokosc);
  // `reportError` przekazuje błąd stronie, a sama odrzucona obietnica by tam nie dotarła.
  plotno.convertToBlob({ type: typ, quality: JAKOSC }).then((plik) => self.postMessage(plik), reportError);
};
