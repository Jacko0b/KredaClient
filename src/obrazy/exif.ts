/**
 * Blok EXIF skrócony do samego obrotu zdjęcia. Reszta, w tym miejsce zrobienia, aparat i miniatura, nie jest potrzebna,
 * żeby pokazać obraz, a bez obrotu zdjęcie z telefonu leżałoby na boku.
 */
import { napis, widokDanych } from "./bajty";

/** JPEG ma ten przedrostek przed blokiem zawsze, WebP czasami, a PNG nigdy. */
export const PRZEDROSTEK_EXIF = "Exif\0\0";

const POLE_OBROTU = 0x0112;
const DLUGOSC_POLA = 12;

/** Nowy blok z samym obrotem, bez przedrostka. Null, gdy obrazu nie trzeba obracać. */
export function samObrot(exif: Uint8Array): Uint8Array | null {
  const obrot = odczytajObrot(exif);
  if (obrot === null) return null;
  const naglowek = [0x49, 0x49, 42, 0, 8, 0, 0, 0]; // najmłodszy bajt pierwszy, katalog od bajtu 8
  const pole = [0x12, 0x01, 3, 0, 1, 0, 0, 0, obrot, 0, 0, 0];
  return Uint8Array.from([...naglowek, 1, 0, ...pole, 0, 0, 0, 0]);
}

/** Od 2 do 8. Null także wtedy, gdy blok jest uszkodzony: przeglądarka też wtedy nie obraca. */
function odczytajObrot(exif: Uint8Array): number | null {
  const tiff = napis(exif, 0, PRZEDROSTEK_EXIF.length) === PRZEDROSTEK_EXIF ? exif.subarray(PRZEDROSTEK_EXIF.length) : exif;
  const dane = widokDanych(tiff);
  const odNajmlodszego = napis(tiff, 0, 2) === "II";
  try {
    const katalog = dane.getUint32(4, odNajmlodszego);
    const ilePol = dane.getUint16(katalog, odNajmlodszego);
    for (let i = 0; i < ilePol; i++) {
      const pole = katalog + 2 + i * DLUGOSC_POLA;
      if (dane.getUint16(pole, odNajmlodszego) !== POLE_OBROTU) continue;
      const obrot = dane.getUint16(pole + 8, odNajmlodszego);
      return obrot >= 2 && obrot <= 8 ? obrot : null;
    }
  } catch (blad) {
    if (!(blad instanceof RangeError)) throw blad; // adres poza blokiem
  }
  return null;
}
