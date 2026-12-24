/** Testy widoku: przeliczanie ekranu na tablicę po przesunięciu i przybliżeniu. */
import { expect, it } from "vitest";
import { obszarNaEkranie, obszarNaTablicy, przesuniecieObrazu, punktNaTablicy } from "./widok";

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
