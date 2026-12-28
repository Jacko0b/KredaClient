/** Gdzie na tablicy staje nowy obraz i jak jest duży. */
import { srodek, type Obrys } from "./geometria";
import type { Obraz } from "./rodzaje/obraz";
import { dlugoscNaTablicy } from "./widok";

const NAJWIEKSZA_CZESC_EKRANU = 0.6;

/** Plik obrazu gotowy do wysłania i pokazania. Wymiary są w pikselach, już po obrocie zdjęcia. */
export interface PlikObrazu {
  plik: Blob;
  /** SHA-256 treści pliku. */
  skrot: string;
  /** SHA-256 wybranego pliku. Tylko gdy `plik` jest zapisany od nowa, bo wtedy w innej przeglądarce może mieć inny skrót. */
  oryginal?: string;
  szerokosc: number;
  wysokosc: number;
}

/**
 * Element na środku ekranu, przesunięty o `odstep` w prawo i w dół. Piksel pliku to jednostka tablicy, chyba że obraz
 * zająłby za dużą część ekranu.
 */
export function obrazNaSrodku({ skrot, szerokosc, wysokosc }: PlikObrazu, ekran: Obrys, odstep: number): Obraz {
  const skala = Math.min(
    dlugoscNaTablicy({ przyblizenie: 1 }, 1),
    (NAJWIEKSZA_CZESC_EKRANU * (ekran.x1 - ekran.x0)) / szerokosc,
    (NAJWIEKSZA_CZESC_EKRANU * (ekran.y1 - ekran.y0)) / wysokosc,
  );
  const bok = (piksele: number) => Math.max(1, Math.round(piksele * skala));
  const cel = srodek(ekran);
  return {
    id: crypto.randomUUID(),
    rodzaj: "obraz",
    skrot,
    x: Math.round(cel.x + odstep - bok(szerokosc) / 2),
    y: Math.round(cel.y + odstep - bok(wysokosc) / 2),
    szerokosc: bok(szerokosc),
    wysokosc: bok(wysokosc),
  };
}
