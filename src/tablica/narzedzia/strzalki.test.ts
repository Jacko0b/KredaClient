/** Testy narzędzi linia i strzałka: groty, kierunek i Shift. Próg i sprzątanie po ruchu sprawdza ksztalty.test.ts. */
import { expect, it, vi } from "vitest";
import type { Otoczenie } from "./narzedzie";
import { linia, strzalka, strzalkaObustronna, strzalkaWstecz } from "./strzalki";

const STYL = { kolor: "#ff0000", grubosc: 20, krycie: 100 };

function narysuj(narzedzie: typeof linia, wskaznik: { x: number; y: number; shift?: true }) {
  const wykonaj = vi.fn<Otoczenie["wykonaj"]>();
  const otoczenie = { styl: STYL, dlugoscNaTablicy: (piksele: number) => piksele * 10, pokazNaZywo() {}, wykonaj };
  const { nacisnieto, przesunieto, puszczono } = narzedzie(otoczenie as unknown as Otoczenie);
  nacisnieto({ x: 1000, y: 1000 });
  przesunieto([wskaznik]);
  puszczono();
  return wykonaj.mock.lastCall![0][0][0];
}

it.each([
  ["linia", linia, "brak"],
  ["strzałka", strzalka, "koniec"],
  ["wstecz", strzalkaWstecz, "poczatek"],
  ["obustronna", strzalkaObustronna, "oba"],
] as const)("%s biegnie od naciśnięcia do puszczenia", (_, narzedzie, groty) => {
  expect(narysuj(narzedzie, { x: 700, y: 1200 })).toEqual({
    operacja: "dodaj",
    element: { id: expect.any(String), rodzaj: "strzalka", x: 1000, y: 1000, dx: -300, dy: 200, groty, ...STYL },
  });
});

it.each([
  ["prawie poziomo", { x: 1400, y: 1100 }, { dx: 400, dy: 0 }],
  ["prawie pionowo w górę", { x: 1100, y: 600 }, { dx: 0, dy: -400 }],
  ["na skos, w miejsce rzutu wskaźnika", { x: 700, y: 1201 }, { dx: -251, dy: 251 }],
])("Shift prostuje co 45 stopni: %s", (_, wskaznik, droga) => {
  expect(narysuj(strzalka, { ...wskaznik, shift: true })).toMatchObject({ element: droga });
});
