/** Testy śladów lasera: łączenie części, gaśnięcie, limit punktów karty i zatrzymanie animacji. */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NAJWIECEJ_PUNKTOW_KARTY } from "./limity";
import { MOJA_KARTA, utworzSlady } from "./slady";

beforeEach(() => void vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] }));
afterEach(() => void vi.useRealTimers());

function slady() {
  const odswiez = vi.fn();
  return { odswiez, slady: utworzSlady(odswiez, (piksele) => piksele) };
}

const punkt = (x: number) => ({ x, y: 0 });

it("gasi ślad po 2 sekundach i przestaje zamawiać klatki", () => {
  const { slady: s, odswiez } = slady();
  s.dodaj(MOJA_KARTA, [punkt(0), punkt(100)], "red");

  vi.advanceTimersByTime(1900);
  expect(s.swieca()).toBe(true);
  vi.advanceTimersByTime(200);
  expect(s.swieca()).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
  expect(odswiez.mock.lastCall![0]).toEqual({ x0: -10, y0: -10, x1: 110, y1: 10 });
});

it("część, która zaczyna się na końcu poprzedniej, przedłuża linię, a inna zaczyna nową", () => {
  const { slady: s, odswiez } = slady();
  s.dodaj(1, [punkt(0), punkt(100)], "red");
  s.dodaj(1, [punkt(100), punkt(200)], "red");
  expect(odswiez.mock.lastCall![0]).toMatchObject({ x0: -10, x1: 210 });
  s.dodaj(1, [punkt(500), punkt(600)], "red");
  expect(odswiez.mock.lastCall![0]).toMatchObject({ x0: 490, x1: 610 });
});

it("naciśnięcie w miejscu, gdzie skończył się poprzedni ślad, świeci od nowa pełny czas, a ruch dołącza do niego", () => {
  const { slady: s, odswiez } = slady();
  s.dodaj(1, [punkt(0)], "red");
  s.dodaj(1, [punkt(0), punkt(100)], "red");
  vi.advanceTimersByTime(1500);

  s.dodaj(1, [punkt(100)], "red");
  expect(odswiez.mock.lastCall![0], "sama kropka, bez dawnej linii").toMatchObject({ x0: 90, x1: 110 });
  s.dodaj(1, [punkt(100), punkt(200)], "red");
  expect(odswiez.mock.lastCall![0], "linia od kropki").toMatchObject({ x0: 90, x1: 210 });

  vi.advanceTimersByTime(1900);
  expect(s.swieca()).toBe(true);
  vi.advanceTimersByTime(200);
  expect(s.swieca()).toBe(false);
});

it("pomija to, co przekracza limit żywych punktów karty, a innej karty nie", () => {
  const { slady: s, odswiez } = slady();
  s.dodaj(1, Array.from({ length: NAJWIECEJ_PUNKTOW_KARTY }, (_, i) => punkt(i)), "red");
  odswiez.mockClear();

  s.dodaj(1, [punkt(9000)], "red");
  expect(odswiez).not.toHaveBeenCalled();
  s.dodaj(2, [punkt(9000)], "red");
  expect(odswiez).toHaveBeenCalledOnce();
});

it("ślad karty, która wyszła, znika od razu, a mój zostaje", () => {
  const { slady: s } = slady();
  s.dodaj(1, [punkt(0)], "red");
  s.zostawTylko([]);
  expect(s.swieca()).toBe(false);
  s.dodaj(MOJA_KARTA, [punkt(0)], "red");
  s.zostawTylko([]);
  expect(s.swieca()).toBe(true);
});
