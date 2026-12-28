/** Testy strzałki: końce, obrys z grotem, trafianie w linię i grot, krótka strzałka, przesuwanie i skalowanie. */
import { describe, expect, it, vi } from "vitest";
import { WSZYSTKO, zawiera, type Punkt } from "../geometria";
import { strzalka, strzalkaMiedzy, type Groty } from "./strzalka";

/** Pełny grot ma przy tej grubości bok 180. */
const STYL = { kolor: "#000000", grubosc: 40, krycie: 100 };

const doMiejsca = (x: number, y: number, groty: Groty = "koniec") => strzalkaMiedzy("a", groty, STYL, { x: 0, y: 0 }, { x, y });

it("pamięta, od którego końca ją narysowano", () => {
  expect(strzalkaMiedzy("a", "oba", STYL, { x: 100, y: 20 }, { x: -50, y: 100 })).toEqual({
    id: "a", rodzaj: "strzalka", x: 100, y: 20, dx: -150, dy: 80, groty: "oba", ...STYL,
  });
});

it("obrys obejmuje połowę grotu, a bez grotów połowę grubości, w górę do całkowitej", () => {
  expect(strzalka.obrys(doMiejsca(-1000, 300))).toEqual({ x0: -1090, y0: -90, x1: 90, y1: 390 });
  expect(strzalka.obrys({ ...doMiejsca(-1000, 300, "brak"), grubosc: 5 })).toEqual({ x0: -1003, y0: -3, x1: 3, y1: 303 });
  expect(strzalka.obrys({ ...doMiejsca(0, 0), grubosc: 5 })).toEqual({ x0: -38, y0: -38, x1: 38, y1: 38 });
});

/** Punkty ścieżek, które rysuje strzałka, i użyte grubości linii. */
function narysowane(element: ReturnType<typeof doMiejsca>) {
  const punkty: Punkt[] = [];
  const zapisz = (x: number, y: number) => void punkty.push({ x, y });
  const ctx = { beginPath() {}, moveTo: zapisz, lineTo: zapisz, arc: vi.fn(), stroke: vi.fn(), fill: vi.fn(), lineWidth: 0 };
  strzalka.narysuj(ctx as never, element, WSZYSTKO, {} as never);
  return { ctx, linia: punkty.slice(0, 2), groty: punkty.slice(2) };
}

it("obrys obejmuje każdy narysowany grot, niezależnie od kierunku i długości", () => {
  for (const dlugosc of [1, 100, 5000]) {
    for (let kat = 0; kat < 2 * Math.PI; kat += 0.1) {
      const element = doMiejsca(Math.round(dlugosc * Math.cos(kat)), Math.round(dlugosc * Math.sin(kat)), "oba");
      for (const { x, y } of narysowane(element).groty) {
        expect(zawiera(strzalka.obrys(element), { x0: x, y0: y, x1: x, y1: y })).toBe(true);
      }
    }
  }
});

it("czubek stoi dokładnie w końcu, a linia kończy się wewnątrz grotu", () => {
  const { linia, groty, ctx } = narysowane(doMiejsca(1000, 0));

  expect(linia).toEqual([{ x: 0, y: 0 }, { x: 874, y: 0 }]);
  expect(groty).toEqual([{ x: 1000, y: 0 }, { x: 820, y: 90 }, { x: 820, y: -90 }]);
  expect(ctx.lineWidth).toBe(40);
});

it("krótka strzałka maleje w całości, więc dwa groty się nie stykają, a linia bez grotów ma pełną grubość", () => {
  const { linia, groty, ctx } = narysowane(doMiejsca(225, 0, "oba")); // grot zajmuje 90, czyli połowę pełnego

  expect(linia.map(({ x }) => Math.round(x))).toEqual([63, 162]);
  expect(groty.map(({ x }) => x)).toEqual([0, 90, 90, 225, 135, 135]);
  expect(ctx.lineWidth).toBe(20);
  expect(narysowane(doMiejsca(225, 0, "brak")).ctx.lineWidth).toBe(40);
});

it("bez długości jest kropką bez grotu", () => {
  const { groty, ctx } = narysowane(doMiejsca(0, 0, "oba"));

  expect(groty).toEqual([]);
  expect(ctx.stroke).not.toHaveBeenCalled();
  expect(ctx.arc).toHaveBeenCalledWith(0, 0, 20, 0, 2 * Math.PI);
});

describe("trafianie z promieniem 10", () => {
  it.each([
    ["w linię", 400, 30, true],
    ["obok linii", 400, 31, false],
    ["przed początkiem", -31, 0, false],
    ["w skrzydło grotu", 830, 80, true],
    ["obok podstawy grotu", 809, 80, false],
    ["za czubkiem", 1010, 0, true],
    ["dalej za czubkiem", 1011, 0, false],
    ["w rogu obrysu", 1000, 90, false],
  ])("%s", (_, x, y, trafia) => {
    expect(strzalka.trafiony(doMiejsca(1000, 0), { x, y }, 10)).toBe(trafia);
    expect(strzalka.trafiony(doMiejsca(-1000, 0), { x: -x, y: -y }, 10), "w lewo").toBe(trafia);
  });

  it("bez grotu jego skrzydeł nie ma", () => {
    expect(strzalka.trafiony(doMiejsca(1000, 0, "brak"), { x: 830, y: 80 }, 10)).toBe(false);
  });
});

it("przesunięcie i skalowanie zmieniają końce, a nie grubość ani groty", () => {
  const element = strzalkaMiedzy("a", "poczatek", STYL, { x: 100, y: 300 }, { x: 201, y: 100 });

  expect(strzalka.przesun(element, 5, -7)).toEqual({ ...element, x: 105, y: 293 });
  expect(strzalka.skaluj(element, 1.5, 0, { x: 0, y: 100 })).toEqual({ ...element, x: 150, y: 100, dx: 152, dy: 0 });
});
