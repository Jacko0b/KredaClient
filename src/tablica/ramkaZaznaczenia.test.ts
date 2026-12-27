/** Testy ramki zaznaczenia: stały odstęp w pikselach ekranu i małe współrzędne płótna także wokół ogromnych elementów. */
import { expect, it, vi } from "vitest";
import type { Obrys } from "./geometria";
import { narysujObwodki, narysujRamke, narysujUchwyty } from "./ramkaZaznaczenia";
import { obszarNaTablicy, ukladWidoku, type Widok } from "./widok";

/** Prostokąt przez środek linii ramki, w pikselach płótna 1000×800, albo undefined, gdy nic nie narysowano. */
function ramka(obrys: Obrys, widok: Widok, gestosc = 1) {
  const roundRect = vi.fn();
  const ctx = { save() {}, restore() {}, resetTransform() {}, beginPath() {}, stroke() {}, roundRect };
  const ekran = obszarNaTablicy(widok, gestosc, { x0: 0, y0: 0, x1: 1000, y1: 800 });
  narysujRamke(ctx as never, obrys, ekran, ukladWidoku(widok, gestosc), gestosc);
  return roundRect.mock.lastCall;
}

it.each([0.5, 1, 4])("przy przybliżeniu %f linia leży 7 px od obrysu", (przyblizenie) => {
  const ekranu = (x: number) => (x * 10) / przyblizenie;
  const obrys = { x0: ekranu(100), y0: ekranu(100), x1: ekranu(500), y1: ekranu(300) };

  expect(ramka(obrys, { x: 0, y: 0, przyblizenie })).toEqual([93, 93, 414, 214, 4]);
});

it("na gęstym ekranie ma tyle samo pikseli CSS", () => {
  const obrys = { x0: 1000, y0: 1000, x1: 2000, y1: 2000 };
  expect(ramka(obrys, { x: 0, y: 0, przyblizenie: 1 }, 2)).toEqual([186, 186, 228, 228, 8]);
});

it("obwódki leżą 3 px od obrysów i są jedną linią, a tych spoza ekranu nie ma", () => {
  const ctx = { save() {}, restore() {}, resetTransform() {}, beginPath() {}, stroke: vi.fn(), rect: vi.fn() };
  const widok = { x: 0, y: 0, przyblizenie: 1 };
  const ekran = obszarNaTablicy(widok, 1, { x0: 0, y0: 0, x1: 1000, y1: 800 });
  const obrys = (x: number) => ({ x0: x, y0: 1000, x1: x + 1000, y1: 2000 });

  narysujObwodki(ctx as never, [obrys(1000), obrys(3000), obrys(1e9)], ekran, ukladWidoku(widok, 1), 1);

  expect(ctx.rect.mock.calls).toEqual([[97.5, 97.5, 105, 105], [297.5, 97.5, 105, 105]]);
  expect(ctx.stroke).toHaveBeenCalledTimes(1);
});

it("daleko od początku tablicy kończy się tuż za ekranem, a poza nim się nie rysuje", () => {
  const widok = { x: 1e12, y: 1e12, przyblizenie: 1 };
  const [x, y, szerokosc, wysokosc] = ramka({ x0: -1e12, y0: 1e12 + 1000, x1: 3e12, y1: 1e12 + 2000 }, widok)!;

  expect([y, wysokosc]).toEqual([93, 114]);
  expect(x).toBeLessThan(-10);
  expect(x).toBeGreaterThan(-100);
  expect(x + szerokosc).toBeGreaterThan(1010);
  expect(x + szerokosc).toBeLessThan(1100);
  expect(ramka({ x0: 0, y0: 0, x1: 100, y1: 100 }, widok)).toBeUndefined();
});

it("uchwyty stoją na linii ramki, także gdy sama ramka jest przycięta do ekranu, a tych spoza ekranu nie ma", () => {
  const widok = { x: 0, y: 0, przyblizenie: 1 };
  const ekran = obszarNaTablicy(widok, 1, { x0: 0, y0: 0, x1: 1000, y1: 800 });
  const ctx = { save() {}, restore() {}, resetTransform() {}, beginPath() {}, stroke() {}, fill() {}, roundRect: vi.fn() };
  const uchwyty = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 0, y: -1 }, { x: -1, y: 0 }] as const;
  const obrys = { x0: 1000, y0: 1000, x1: 15_000, y1: 3000 };

  narysujUchwyty(ctx as never, [...uchwyty], false, obrys, ekran, ukladWidoku(widok, 1), 1);

  // Lewy górny róg w (93, 93), środek góry w (800, 93) i środek lewego boku w (93, 200). Linia leży w środku wymiarów.
  expect(ctx.roundRect.mock.calls).toEqual([[88, 88, 10, 10, 2], [792, 90, 16, 6, 3], [90, 192, 6, 16, 3]]);
});
