/**
 * Rozpoznaje format obrazu po zawartości i zostawia w pliku tylko to, co wpływa na wygląd. Miejsce zrobienia zdjęcia
 * i inne dane o nim znikają, zanim plik opuści przeglądarkę. Bajty są wycinane, a obraz nie zapisuje się od nowa, więc
 * jakość się nie zmienia, a ten sam plik zawsze daje ten sam skrót.
 */
import { bajtyNapisu, napis, polacz, widokDanych } from "./bajty";
import { PRZEDROSTEK_EXIF, samObrot } from "./exif";

export type Format = "png" | "jpeg" | "webp" | "gif";

const POCZATEK_PNG = "\x89PNG\r\n\x1a\n";

export function rozpoznajFormat(bajty: Uint8Array): Format | null {
  if (napis(bajty, 0, 8) === POCZATEK_PNG) return "png";
  if (napis(bajty, 0, 3) === "\xff\xd8\xff") return "jpeg";
  if (napis(bajty, 0, 4) === "RIFF" && napis(bajty, 8, 4) === "WEBP") return "webp";
  if (/^GIF8[79]a$/.test(napis(bajty, 0, 6))) return "gif";
  return null;
}

/** Plik urwany albo uszkodzony wychodzi urwany w tym samym miejscu. Czy da się go pokazać, rozstrzyga dopiero dekoder. */
export function bezMetadanych(bajty: Uint8Array, format: Format): Uint8Array {
  if (format === "jpeg") return jpegBezMetadanych(bajty);
  if (format === "png") return pngBezMetadanych(bajty);
  if (format === "webp") return webpBezMetadanych(bajty);
  return bajty; // GIF nie ma EXIF, a aparaty go nie zapisują
}

// —— JPEG: segmenty, każdy od 0xFF i znacznika ——————————————————————————————

const JPEG_KONIEC = 0xd9;
const JPEG_DANE_OBRAZU = 0xda;
const JPEG_KOMENTARZ = 0xfe;
const JPEG_APP0 = 0xe0;
const JPEG_APP1 = 0xe1;
const JPEG_APP2 = 0xe2;
const JPEG_APP14 = 0xee;
const JPEG_APP15 = 0xef;

function jpegBezMetadanych(bajty: Uint8Array): Uint8Array {
  const dane = widokDanych(bajty);
  const czesci = [bajty.subarray(0, 2)];
  let od = nastepnySegment(bajty, 2);
  while (od + 4 <= bajty.length && bajty[od + 1] !== JPEG_KONIEC) {
    const znacznik = bajty[od + 1];
    const koniec = od + 2 + dane.getUint16(od + 2);
    const nastepny = nastepnySegment(bajty, koniec);
    const tresc = bajty.subarray(od + 4, koniec);
    if (znacznik === JPEG_DANE_OBRAZU) czesci.push(bajty.subarray(od, nastepny));
    else if (potrzebnyWJpeg(znacznik, tresc)) czesci.push(bajty.subarray(od, koniec));
    else if (znacznik === JPEG_APP1) czesci.push(...segmentZObrotem(tresc));
    od = nastepny;
  }
  // Za końcem obrazu telefony dopisują film albo drugi obraz z własnymi danymi o miejscu.
  if (od < bajty.length) czesci.push(Uint8Array.of(0xff, JPEG_KONIEC));
  return polacz(czesci);
}

/** Pomija skompresowane dane, w których po 0xFF stoi zero albo znacznik wznowienia (0xD0–0xD7), i wypełnienie z 0xFF. */
function nastepnySegment(bajty: Uint8Array, od: number): number {
  for (let i = od; i + 1 < bajty.length; i++) {
    const znacznik = bajty[i + 1];
    if (bajty[i] === 0xff && znacznik >= 0xc0 && znacznik !== 0xff && !(znacznik >= 0xd0 && znacznik < JPEG_KONIEC)) return i;
  }
  return bajty.length;
}

/** Z segmentów APP kolory zależą od JFIF (0), profilu kolorów (2) i Adobe (14). */
function potrzebnyWJpeg(znacznik: number, tresc: Uint8Array): boolean {
  if (znacznik === JPEG_KOMENTARZ) return false;
  if (znacznik < JPEG_APP0 || znacznik > JPEG_APP15) return true;
  if (znacznik === JPEG_APP2) return napis(tresc, 0, 12) === "ICC_PROFILE\0";
  return znacznik === JPEG_APP0 || znacznik === JPEG_APP14;
}

function segmentZObrotem(tresc: Uint8Array): Uint8Array[] {
  const obrot = napis(tresc, 0, PRZEDROSTEK_EXIF.length) === PRZEDROSTEK_EXIF ? samObrot(tresc) : null;
  if (!obrot) return [];
  const dlugosc = 2 + PRZEDROSTEK_EXIF.length + obrot.length; // liczy się razem z dwoma bajtami, w których jest zapisana
  return [Uint8Array.of(0xff, JPEG_APP1, 0, dlugosc), bajtyNapisu(PRZEDROSTEK_EXIF), obrot];
}

// —— PNG: długość, typ, treść i suma kontrolna ——————————————————————————————

/** Kawałki spoza obowiązkowych, od których zależą przezroczystość, kolory i animacja. */
const POTRZEBNE_W_PNG = new Set(["tRNS", "gAMA", "cHRM", "sRGB", "iCCP", "cICP", "acTL", "fcTL", "fdAT"]);

function pngBezMetadanych(bajty: Uint8Array): Uint8Array {
  const dane = widokDanych(bajty);
  const czesci = [bajty.subarray(0, POCZATEK_PNG.length)];
  let od = POCZATEK_PNG.length;
  let typ = "";
  while (od + 12 <= bajty.length && typ !== "IEND") {
    typ = napis(bajty, od + 4, 4);
    const koniecTresci = od + 8 + dane.getUint32(od);
    const obowiazkowy = /^[A-Z]/.test(typ);
    if (obowiazkowy || POTRZEBNE_W_PNG.has(typ)) czesci.push(bajty.subarray(od, koniecTresci + 4));
    else if (typ === "eXIf") czesci.push(...kawalekPngZObrotem(bajty.subarray(od + 8, koniecTresci)));
    od = koniecTresci + 4;
  }
  return polacz(czesci);
}

function kawalekPngZObrotem(exif: Uint8Array): Uint8Array[] {
  const obrot = samObrot(exif);
  if (!obrot) return [];
  const tresc = polacz([bajtyNapisu("eXIf"), obrot]);
  return [liczba32(obrot.length), tresc, liczba32(sumaKontrolna(tresc))];
}

/** CRC-32 w odmianie, której używa PNG. */
function sumaKontrolna(bajty: Uint8Array): number {
  let suma = 0xffffffff;
  for (const bajt of bajty) {
    suma ^= bajt;
    for (let bit = 0; bit < 8; bit++) suma = (suma >>> 1) ^ (suma & 1 ? 0xedb88320 : 0);
  }
  return ~suma >>> 0;
}

function liczba32(liczba: number, odNajmlodszego = false): Uint8Array {
  const bajty = new Uint8Array(4);
  widokDanych(bajty).setUint32(0, liczba, odNajmlodszego);
  return bajty;
}

// —— WebP: typ, długość i treść dopełniona do parzystej liczby bajtów ————————————————

const POTRZEBNE_W_WEBP = new Set(["VP8 ", "VP8L", "ALPH", "ANIM", "ANMF", "ICCP"]);
const NAGLOWEK_WEBP = 12;
/** Bity w pierwszym bajcie VP8X, które zapowiadają EXIF i XMP. */
const FLAGA_EXIF = 0x08;
const FLAGA_XMP = 0x04;

function webpBezMetadanych(bajty: Uint8Array): Uint8Array {
  const dane = widokDanych(bajty);
  const czesci: Uint8Array[] = [];
  let rozszerzenie: Uint8Array | undefined;
  for (let od = NAGLOWEK_WEBP; od + 8 <= bajty.length; ) {
    const typ = napis(bajty, od, 4);
    const dlugosc = dane.getUint32(od + 4, true);
    const nastepny = od + 8 + dlugosc + (dlugosc % 2);
    if (typ === "VP8X") {
      rozszerzenie = bajty.slice(od, nastepny); // kopia, bo zmienią się w niej flagi
      rozszerzenie[8] &= ~(FLAGA_EXIF | FLAGA_XMP);
      czesci.push(rozszerzenie);
    } else if (POTRZEBNE_W_WEBP.has(typ)) {
      czesci.push(bajty.subarray(od, nastepny));
    } else if (typ === "EXIF") {
      const obrot = samObrot(bajty.subarray(od + 8, od + 8 + dlugosc));
      if (obrot && rozszerzenie) {
        rozszerzenie[8] |= FLAGA_EXIF;
        czesci.push(bajtyNapisu("EXIF"), liczba32(obrot.length, true), obrot);
      }
    }
    od = nastepny;
  }
  const tresc = polacz([bajtyNapisu("WEBP"), ...czesci]);
  return polacz([bajtyNapisu("RIFF"), liczba32(tresc.length, true), tresc]);
}
