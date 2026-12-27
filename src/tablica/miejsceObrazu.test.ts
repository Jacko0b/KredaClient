/** Testy miejsca i rozmiaru nowego obrazu. */
import { expect, it } from "vitest";
import { obrazNaSrodku } from "./miejsceObrazu";

const EKRAN = { x0: 1000, y0: 2000, x1: 11_000, y1: 7000 }; // 1000×500 jednostek

const wstawiony = (szerokosc: number, wysokosc: number, odstep = 0) =>
  obrazNaSrodku({ plik: new Blob(), skrot: "s", szerokosc, wysokosc }, EKRAN, odstep);

it.each([
  ["mały zostaje w swoim rozmiarze", 200, 100, { x: 5000, y: 4000, szerokosc: 2000, wysokosc: 1000 }],
  ["szeroki zajmuje 60% szerokości", 4000, 1000, { x: 3000, y: 3750, szerokosc: 6000, wysokosc: 1500 }],
  ["wysoki zajmuje 60% wysokości", 1000, 4000, { x: 5625, y: 3000, szerokosc: 750, wysokosc: 3000 }],
  ["bardzo wąski ma choć najmniejszy bok", 100_000, 1, { szerokosc: 6000, wysokosc: 1 }],
])("%s", (_, szerokosc, wysokosc, miejsce) => {
  expect(wstawiony(szerokosc, wysokosc)).toMatchObject(miejsce);
});

it("następny z kilku leży dalej w prawo i w dół", () => {
  expect(wstawiony(200, 100, 240)).toMatchObject({ x: 5240, y: 4240 });
});
