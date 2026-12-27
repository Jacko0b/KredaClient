/** Testy czyszczenia plików: co znika, co zostaje i czy obrót zdjęcia przeżywa w każdym formacie. */
import { crc32 } from "node:zlib";
import { describe, expect, it } from "vitest";
import { bezMetadanych, rozpoznajFormat, type Format } from "./metadane";

const OBROT = 0x0112;
const GPS = 0x8825;

const bufor = (...czesci: (string | number[] | Uint8Array)[]) =>
  Buffer.concat(czesci.map((czesc) => (typeof czesc === "string" ? Buffer.from(czesc, "latin1") : Buffer.from(czesc))));

/** Blok EXIF z podanymi polami, każde z wartością 6: dla obrotu to ćwierć obrotu w prawo. */
function exif(odNajmlodszego: boolean, ...pola: number[]): Buffer {
  const liczba = (bajty: 2 | 4, n: number) => {
    const wynik = Buffer.alloc(bajty);
    if (odNajmlodszego) wynik.writeUIntLE(n, 0, bajty);
    else wynik.writeUIntBE(n, 0, bajty);
    return wynik;
  };
  const pole = (znacznik: number) => bufor(liczba(2, znacznik), liczba(2, 3), liczba(4, 1), liczba(2, 6), [0, 0]);
  return bufor(odNajmlodszego ? "II" : "MM", liczba(2, 42), liczba(4, 8), liczba(2, pola.length), ...pola.map(pole), liczba(4, 0));
}
const SAM_OBROT = exif(true, OBROT);

const segment = (znacznik: number, tresc: string | Uint8Array) =>
  bufor([0xff, znacznik, 0, tresc.length + 2], tresc);
const app1 = (blok: Uint8Array) => segment(0xe1, bufor("Exif\0\0", blok));

function kawalekPng(typ: string, tresc: Uint8Array): Buffer {
  const [dlugosc, suma] = [Buffer.alloc(4), Buffer.alloc(4)];
  dlugosc.writeUInt32BE(tresc.length);
  suma.writeUInt32BE(crc32(bufor(typ, tresc)));
  return bufor(dlugosc, typ, tresc, suma);
}

function kawalekWebp(typ: string, tresc: Uint8Array): Buffer {
  const dlugosc = Buffer.alloc(4);
  dlugosc.writeUInt32LE(tresc.length);
  return bufor(typ, dlugosc, tresc, tresc.length % 2 ? [0] : []);
}
function webp(...kawalki: Uint8Array[]): Buffer {
  const dlugosc = Buffer.alloc(4);
  dlugosc.writeUInt32LE(4 + bufor(...kawalki).length);
  return bufor("RIFF", dlugosc, "WEBP", ...kawalki);
}

function oczyszczony(plik: Buffer, format: Format) {
  expect(rozpoznajFormat(plik)).toBe(format);
  return Buffer.from(bezMetadanych(plik, format)).toString("latin1");
}
const napis = (...czesci: Uint8Array[]) => bufor(...czesci).toString("latin1");

describe("JPEG", () => {
  const POCZATEK = bufor([0xff, 0xd8]);
  const KONIEC = bufor([0xff, 0xd9]);
  const JFIF = segment(0xe0, "JFIF");
  const PROFIL = segment(0xe2, "ICC_PROFILE\0abc");
  const TABLICA = segment(0xdb, "tablica");
  // W skompresowanych danych 0xFF 0x00 i znaczniki wznowienia nie zaczynają segmentu.
  const DANE = bufor(segment(0xda, "x"), [1, 0xff, 0, 0xe1, 2, 0xff, 0xd3, 3]);

  it("zostawia obraz, profil kolorów i sam obrót", () => {
    const plik = bufor(
      POCZATEK, JFIF, app1(exif(false, OBROT, GPS)), segment(0xe1, "http://ns.adobe.com/xap/1.0/\0GPSLatitude"),
      segment(0xed, "Photoshop"), segment(0xe2, "MPF\0"), PROFIL, segment(0xfe, "komentarz"), [0xff], TABLICA, DANE, KONIEC,
    );
    expect(oczyszczony(plik, "jpeg")).toBe(napis(POCZATEK, JFIF, app1(SAM_OBROT), PROFIL, TABLICA, DANE, KONIEC));
  });

  it("odcina to, co telefon dopisał za końcem obrazu, ale zostawia następne przebiegi obrazu", () => {
    const obraz = bufor(POCZATEK, DANE, TABLICA, DANE, KONIEC);
    expect(oczyszczony(bufor(obraz, POCZATEK, app1(exif(true, GPS)), KONIEC), "jpeg")).toBe(napis(obraz));
  });

  it.each([
    ["bez obrotu", exif(true, GPS)],
    ["uszkodzony", exif(true, OBROT).subarray(0, 15)],
    ["z katalogiem poza blokiem", bufor("II", [42, 0, 255, 255, 255, 255])],
    ["pusty", Buffer.alloc(0)],
  ])("usuwa cały EXIF: %s", (_, blok) => {
    expect(oczyszczony(bufor(POCZATEK, app1(blok), DANE, KONIEC), "jpeg")).toBe(napis(POCZATEK, DANE, KONIEC));
  });

  it("urwany plik zostaje urwany, a segment o zerowej długości nie zatrzymuje pracy", () => {
    expect(oczyszczony(bufor(POCZATEK, DANE), "jpeg")).toBe(napis(POCZATEK, DANE));
    expect(oczyszczony(bufor(POCZATEK, [0xff, 0xe1, 0, 0], DANE, KONIEC), "jpeg")).toBe(napis(POCZATEK, DANE, KONIEC));
  });
});

it("PNG zostawia kawałki, od których zależy wygląd, i sam obrót z dobrą sumą kontrolną", () => {
  const poczatek = bufor([0x89], "PNG\r\n\x1a\n");
  const potrzebne = ["IHDR", "iCCP", "tRNS", "IDAT", "IEND"].map((typ) => kawalekPng(typ, bufor(typ)));
  const [naglowek, ...reszta] = potrzebne;
  const plik = bufor(
    poczatek, naglowek, kawalekPng("eXIf", exif(false, OBROT, GPS)), kawalekPng("iTXt", bufor("GPSLatitude")), ...reszta, "ogon",
  );
  expect(oczyszczony(plik, "png")).toBe(napis(poczatek, naglowek, kawalekPng("eXIf", SAM_OBROT), ...reszta));
});

describe("WebP", () => {
  const vp8x = (flagi: number) => kawalekWebp("VP8X", bufor([flagi, 0, 0, 0, 2, 0, 0, 1, 0, 0]));
  const obraz = kawalekWebp("VP8 ", bufor("dane!")); // nieparzysta długość
  const xmp = kawalekWebp("XMP ", bufor("GPSLatitude"));

  it("zostawia obraz i sam obrót, a flagi i długość zgadzają się z treścią", () => {
    const plik = webp(vp8x(0x3c), obraz, kawalekWebp("EXIF", bufor("Exif\0\0", exif(true, OBROT, GPS))), xmp);
    expect(oczyszczony(plik, "webp")).toBe(napis(webp(vp8x(0x38), obraz, kawalekWebp("EXIF", SAM_OBROT))));
  });

  it("bez obrotu usuwa EXIF razem z jego flagą", () => {
    const plik = webp(vp8x(0x0c), obraz, kawalekWebp("EXIF", exif(false, GPS)), xmp);
    expect(oczyszczony(plik, "webp")).toBe(napis(webp(vp8x(0), obraz)));
  });
});

it.each(["to nie jest obraz", "", "RIFF1234WAVE", "GIF90a", "<svg xmlns='http://www.w3.org/2000/svg'/>"])(
  "nie jest obrazem: %j",
  (tresc) => {
    expect(rozpoznajFormat(bufor(tresc))).toBeNull();
  },
);
