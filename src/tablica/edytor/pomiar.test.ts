/** Testy pomiaru tekstu: rozmiar prostokąta, miejsce karetki i litera, w którą trafiono. */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { udawajPismo } from "../pismo.atrapa";
import { miejsceKaretki, pozycjaKaretki, zmierz } from "./pomiar";

beforeEach(udawajPismo); // litera rozmiaru 240 ma szerokość 120, a wiersz wysokość 324
afterEach(() => void vi.restoreAllMocks());

const fragment = (tekst: string, rozmiar = 240) => ({ tekst, rozmiar, kolor: "#000000" });

it("prostokąt ma szerokość najdłuższego wiersza, a pusty wiersz też zajmuje miejsce", () => {
  expect(zmierz([fragment("abc\nabcde\n")])).toEqual({ szerokosc: 600, wysokosc: 972 });
  expect(zmierz([fragment("")]), "serwer nie przyjmuje zerowej szerokości").toEqual({ szerokosc: 1, wysokosc: 324 });
  expect(zmierz([fragment("ab"), fragment("c\nd", 480)]), "wiersz ma wysokość największych liter").toEqual({
    szerokosc: 480, wysokosc: 1296,
  });
});

it("karetka stoi za znakami, które są przed nią w jej wierszu", () => {
  expect(miejsceKaretki("abc\nde", 2, 240)).toEqual({ x: 240, y: 0 });
  expect(miejsceKaretki("abc\nde", 4, 240)).toEqual({ x: 0, y: 324 });
});

it("kliknięcie stawia karetkę przy bliższym brzegu litery, a poza tekstem na jego końcu", () => {
  const TEKST = "abc\nde";
  const pozycja = (x: number, y: number) => pozycjaKaretki(TEKST, { x, y }, 240);
  expect([pozycja(50, 10), pozycja(70, 10), pozycja(9000, 10)]).toEqual([0, 1, 3]);
  expect([pozycja(-50, 400), pozycja(130, 400), pozycja(9000, 9000), pozycja(50, -10)]).toEqual([4, 5, 6, 0]);
});

it("karetka nie staje w środku emoji", () => {
  const ASTRONAUTKA = "👩🏽‍🚀"; // siedem jednostek UTF-16
  expect(pozycjaKaretki(`${ASTRONAUTKA}a`, { x: 300, y: 0 }, 240)).toBe(0);
  expect(pozycjaKaretki(`${ASTRONAUTKA}a`, { x: 500, y: 0 }, 240)).toBe(ASTRONAUTKA.length);
});
