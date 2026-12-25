/** Testy kreski: zapis punktów z naciskiem, obrys, trafianie i przesuwanie. */
import { describe, expect, it } from "vitest";
import { kreska, kreskaZPunktow, promienLinii, punktyKreski } from "./kreska";

const STYL = { kolor: "#000000", grubosc: 40, krycie: 100 };

describe("zapis punktów", () => {
  it("mysz: przesunięcia od poprzedniego punktu, bez nacisku", () => {
    const element = kreskaZPunktow("a", STYL, [{ x: 100, y: 50 }, { x: 110, y: 40 }, { x: 105, y: 45 }]);

    expect(element).toEqual({
      id: "a", rodzaj: "kreska", x: 100, y: 50, przesuniecia: [[10, -10], [-5, 5]], ...STYL,
    });
  });

  it("pen: nacisk ma każdy punkt, także pierwszy", () => {
    const element = kreskaZPunktow("a", STYL, [{ x: 0, y: 0, nacisk: 0 }, { x: 10, y: 0, nacisk: 700 }]);

    expect(element.przesuniecia).toEqual([[0, 0, 0], [10, 0, 700]]);
    expect(punktyKreski(element)).toEqual([{ x: 0, y: 0, nacisk: 0 }, { x: 10, y: 0, nacisk: 700 }]);
  });
});

it("nacisk zwęża linię, ale nigdy do zera, a bez nacisku ma ona pełną grubość", () => {
  expect(promienLinii(40)).toBe(20);
  expect(promienLinii(40, 1000)).toBe(20);
  expect(promienLinii(40, 500)).toBeLessThan(20);
  expect(promienLinii(40, 0)).toBeGreaterThan(0);
});

it("obrys obejmuje wszystkie punkty i połowę grubości, zaokrągloną w górę", () => {
  const element = kreskaZPunktow("a", { ...STYL, grubosc: 5 }, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: -30 }]);

  expect(kreska.obrys(element)).toEqual({ x0: -3, y0: -33, x1: 103, y1: 3 });
});

describe("trafianie", () => {
  const pozioma = kreskaZPunktow("a", STYL, [{ x: 0, y: 0 }, { x: 1000, y: 0 }]);

  it("liczy odległość od linii między punktami i jej grubość", () => {
    expect(kreska.trafiony(pozioma, { x: 500, y: 30 }, 10)).toBe(true);
    expect(kreska.trafiony(pozioma, { x: 500, y: 31 }, 10)).toBe(false);
    expect(kreska.trafiony(pozioma, { x: 1031, y: 0 }, 10)).toBe(false);
  });

  it("na zakręcie liczy odległość od krzywej, a nie od punktu, który ona omija", () => {
    const zakret = kreskaZPunktow("a", STYL, [{ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 1000, y: 1000 }]);

    expect(kreska.trafiony(zakret, { x: 750, y: 250 }, 1)).toBe(true);
    expect(kreska.trafiony(zakret, { x: 1000, y: 0 }, 10)).toBe(false);
  });

  it("trafia kropkę, czyli kreskę z jednym punktem", () => {
    const kropka = kreskaZPunktow("a", STYL, [{ x: 5, y: 5 }]);

    expect(kreska.trafiony(kropka, { x: 5, y: 34 }, 10)).toBe(true);
    expect(kreska.trafiony(kropka, { x: 5, y: 36 }, 10)).toBe(false);
  });
});

it("przesuwa całą kreskę i nie rusza pierwotnej", () => {
  const element = kreskaZPunktow("a", STYL, [{ x: 0, y: 0 }, { x: 10, y: 20 }]);

  const przesunieta = kreska.przesun(element, 100, -50);

  expect(punktyKreski(przesunieta)).toEqual([{ x: 100, y: -50 }, { x: 110, y: -30 }]);
  expect(element.x).toBe(0);
});
