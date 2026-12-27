/** Testy ramki zaznaczenia: stały odstęp w pikselach ekranu i małe współrzędne płótna także wokół ogromnych elementów. */
import { expect, it, vi } from "vitest";
import type { Obrys } from "./geometria";
import { narysujRamke } from "./ramkaZaznaczenia";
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
