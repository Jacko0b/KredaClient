/** Testy narzędzi linia i strzałka: groty, kierunek, Shift i przypinanie końców. Próg i sprzątanie po ruchu sprawdza ksztalty.test.ts. */
import { describe, expect, it, vi } from "vitest";
import type { Punkt } from "../geometria";
import { ksztalt, ksztaltMiedzy, type Ksztalt } from "../rodzaje/ksztalt";
import type { Strzalka } from "../rodzaje/strzalka";
import type { Otoczenie, PunktWskaznika } from "./narzedzie";
import { linia, strzalka, strzalkaObustronna, strzalkaWstecz } from "./strzalki";

const STYL = { kolor: "#ff0000", grubosc: 20, krycie: 100 };

/** Od (1000, 1000) do wskaźnika, nad podanymi elementami. */
function narysuj(narzedzie: typeof linia, wskaznik: Omit<PunktWskaznika, "nacisk">, ...elementy: Ksztalt[]) {
  const wykonaj = vi.fn<Otoczenie["wykonaj"]>();
  const otoczenie = {
    styl: STYL,
    dlugoscNaTablicy: (piksele: number) => piksele * 10,
    trafione: (punkt: Punkt, promien: number) => elementy.filter((element) => ksztalt.trafiony(element, punkt, promien)),
    pokazNaZywo() {},
    wykonaj,
  };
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

describe("przy kształcie", () => {
  const kwadrat = (id: string, x: number) => ksztaltMiedzy(id, "prostokat", STYL, { x, y: 500 }, { x: x + 1000, y: 1500 });
  const lewy = kwadrat("lewy", -50); // prawy bok 5 px od miejsca naciśnięcia
  const prawy = kwadrat("prawy", 2000);

  it("oba końce przypinają się do najbliższych miejsc obrysów", () => {
    expect(narysuj(strzalka, { x: 1950, y: 1200 }, lewy, prawy)).toMatchObject({
      element: {
        x: 950, y: 1000, dx: 1050, dy: 200,
        przypiecia: { poczatek: { element: "lewy", x: 1, y: 0.5 }, koniec: { element: "prawy", x: 0, y: 0.7 } },
      },
    });
  });

  it("z Shiftem koniec jest prosto i wolny, choć początek się przypina", () => {
    const { element } = narysuj(strzalka, { x: 1950, y: 1050, shift: true }, lewy, prawy) as { element: Strzalka };

    expect(element).toMatchObject({ x: 950, y: 1000, dx: 1000, dy: 0 });
    expect(element.przypiecia).toEqual({ poczatek: { element: "lewy", x: 1, y: 0.5 } });
  });

  it("na środku wypełnionego kształtu koniec zostaje tam, gdzie go puszczono", () => {
    const { element } = narysuj(strzalka, { x: 2500, y: 1000 }, { ...prawy, wypelnienie: "#99b3ff" }) as { element: Strzalka };

    expect(element).toMatchObject({ x: 1000, y: 1000, dx: 1500, dy: 0 });
    expect(element.przypiecia).toBeUndefined();
  });

  it("palec przypina z większej odległości niż mysz", () => {
    const wskaznik = { x: 1800, y: 1000 };

    expect(narysuj(strzalka, wskaznik, prawy)).not.toHaveProperty("element.przypiecia");
    expect(narysuj(strzalka, { ...wskaznik, palec: true }, prawy)).toMatchObject({ element: { dx: 1000 } });
  });
});
