/** Testy widoku: przeliczanie ekranu na tablicę po przesunięciu i przybliżeniu oraz widok, który pokazuje podany obszar. */
import { expect, it } from "vitest";
import {
  miejsceNaTablicy,
  nastepnyProg,
  obszarNaEkranie,
  obszarNaTablicy,
  przesuniecieObrazu,
  przybliz,
  punktNaTablicy,
  ukladOdMiejsca,
  widokNaObszar,
} from "./widok";

const widok = { x: 1000, y: -500, przyblizenie: 2 };

it("punkt ekranu zamienia na dziesiąte części jednostki", () => {
  expect(punktNaTablicy(widok, { x: 0, y: 0 })).toEqual({ x: 1000, y: -500 });
  expect(punktNaTablicy(widok, { x: 100, y: 10.13 })).toEqual({ x: 1500, y: -449 });
});

it("obszar płótna i tablicy to ten sam prostokąt, a niepełne piksele są zakryte", () => {
  const piksele = { x0: 0, y0: 0, x1: 400, y1: 200 };
  const obszar = obszarNaTablicy(widok, 2, piksele);

  expect(obszar).toEqual({ x0: 1000, y0: -500, x1: 2000, y1: 0 });
  expect(obszarNaEkranie(widok, 2, obszar)).toEqual(piksele);
  expect(obszarNaEkranie(widok, 2, { x0: 1001, y0: -499, x1: 1001, y1: -499 })).toEqual({ x0: 0, y0: 0, x1: 1, y1: 1 });
});

it("obraz przesuwa się o całe piksele, a drobne kroki nie gubią się i nie sumują błędu", () => {
  const na = (x: number) => ({ x, y: 0, przyblizenie: 1 });
  const kroki = Array.from({ length: 100 }, (_, i) => przesuniecieObrazu(na(i * 3), na((i + 1) * 3), 1).dx);

  expect(kroki.every(Number.isInteger)).toBe(true);
  expect(kroki.reduce((suma, dx) => suma + dx)).toBe(-30);
});

it("układ od miejsca tablicy zaczyna się w punkcie ekranu, w którym to miejsce widać, także na końcu tablicy", () => {
  const daleko = { x: 1_000_000_000, y: -1_000_000_000 };
  const zDaleka = { x: daleko.x - 5000, y: daleko.y - 3000, przyblizenie: 0.5 };

  expect(ukladOdMiejsca(widok, 1, { x: 1500, y: 0 })).toEqual({ a: 0.2, e: 100, f: 100 });
  expect(ukladOdMiejsca(zDaleka, 1, daleko)).toEqual({ a: 0.05, e: 250, f: 150 });
});

it("przybliżanie zostawia miejsce pod punktem ekranu i nie wychodzi poza zakres", () => {
  const zmieniany = { ...widok };
  const punkt = { x: 300, y: 100 };
  const przed = miejsceNaTablicy(zmieniany, punkt);

  expect(przybliz(zmieniany, 100, punkt)).toBe(true);
  expect(zmieniany.przyblizenie).toBe(4);
  expect(miejsceNaTablicy(zmieniany, punkt)).toEqual(przed);

  const naGranicy = { ...zmieniany };
  expect(przybliz(zmieniany, 5, { x: 7, y: 9 })).toBe(false);
  expect(zmieniany).toEqual(naGranicy);

  przybliz(zmieniany, 0.01, punkt);
  expect(zmieniany.przyblizenie).toBe(0.5);
});

it("próg to najbliższy w wybraną stronę, a na granicy go nie ma", () => {
  expect([nastepnyProg(137, 1), nastepnyProg(137, -1)]).toEqual([150, 125]);
  expect([nastepnyProg(125, 1), nastepnyProg(125, -1)]).toEqual([150, 100]);
  expect([nastepnyProg(400, 1), nastepnyProg(50, -1)]).toEqual([undefined, undefined]);
});

it.each([
  ["takie samo okno daje ten sam widok", { x0: 700, y0: -300, x1: 15_100, y1: 8700 }, { x: 700, y: -300, przyblizenie: 1 }],
  ["mniejszy obszar mieści się cały", { x0: 0, y0: 0, x1: 3600, y1: 4500 }, { x: -1800, y: 0, przyblizenie: 2 }],
  ["większy obszar mieści się cały", { x0: 0, y0: 0, x1: 18_000, y1: 9000 }, { x: 0, y: -1125, przyblizenie: 0.8 }],
  ["z za dużego zostaje środek przy 50%", { x0: 0, y0: 0, x1: 100_000, y1: 100_000 }, { x: 35_600, y: 41_000, przyblizenie: 0.5 }],
  ["bardzo mały jest na środku przy 400%", { x0: 1000, y0: 1000, x1: 1001, y1: 1001 }, { x: -799.5, y: -124.5, przyblizenie: 4 }],
])("widok na obszar w oknie 1440×900: %s", (_, obszar, wynik) => {
  expect(widokNaObszar(obszar, 1440, 900)).toEqual(wynik);
});
