/** Testy kształtu: rogi, obrys, wypełnienie, trafianie w linię i wnętrze, przesuwanie i skalowanie. */
import { describe, expect, it } from "vitest";
import { ksztalt, ksztaltMiedzy, type Figura } from "./ksztalt";

const STYL = { kolor: "#000000", grubosc: 40, krycie: 100 };

/** Kształt o lewym górnym rogu (0, 0). */
const wPoczatku = (figura: Figura, szerokosc: number, wysokosc: number) =>
  ksztaltMiedzy("a", figura, STYL, { x: 0, y: 0 }, { x: szerokosc, y: wysokosc });

it("przeciwległe rogi w dowolnej kolejności dają ten sam kształt", () => {
  const chce = { id: "a", rodzaj: "ksztalt", figura: "kolo", x: -50, y: 20, szerokosc: 150, wysokosc: 80, ...STYL };

  expect(ksztaltMiedzy("a", "kolo", STYL, { x: 100, y: 20 }, { x: -50, y: 100 })).toEqual(chce);
  expect(ksztaltMiedzy("a", "kolo", STYL, { x: -50, y: 100 }, { x: 100, y: 20 })).toEqual(chce);
});

it("obrys obejmuje połowę grubości, zaokrągloną w górę", () => {
  const element = { ...wPoczatku("prostokat", 100, 0), grubosc: 5 };

  expect(ksztalt.obrys(element)).toEqual({ x0: -3, y0: -3, x1: 103, y1: 3 });
});

describe("trafianie z promieniem 10 w linię o połowie grubości 20", () => {
  it.each([
    ["na boku", 500, 0, true],
    ["od środka boku do wewnątrz", 500, 30, true],
    ["dalej do wewnątrz", 500, 31, false],
    ["na zewnątrz boku", 1030, 300, true],
    ["dalej na zewnątrz", 1031, 300, false],
    ["w środku", 500, 300, false],
    ["na ukos od rogu", 1021, 621, true],
    ["dalej na ukos od rogu", 1022, 622, false],
  ])("prostokąt %s", (_, x, y, trafia) => {
    expect(ksztalt.trafiony(wPoczatku("prostokat", 1000, 600), { x, y }, 10)).toBe(trafia);
  });

  it.each([
    ["na skraju", 1000, 300, true],
    ["na zewnątrz skraju", 1030, 300, true],
    ["dalej na zewnątrz", 1031, 300, false],
    ["od góry do wewnątrz", 500, 30, true],
    ["dalej od góry do wewnątrz", 500, 31, false],
    ["w rogu prostokąta", 0, 0, false],
    ["w środku", 500, 300, false],
  ])("elipsa %s", (_, x, y, trafia) => {
    expect(ksztalt.trafiony(wPoczatku("kolo", 1000, 600), { x, y }, 10)).toBe(trafia);
  });

  it("na skos liczy odległość od łuku elipsy, a nie wzdłuż promienia", () => {
    const [a, b, kat] = [500, 100, 0.4];
    const dlugosc = Math.hypot(b * Math.cos(kat), a * Math.sin(kat));
    /** Punkt oddalony od elipsy o tyle, wzdłuż prostej prostopadłej do niej. */
    const oddalony = (o: number) => ({
      x: a + a * Math.cos(kat) + (o * b * Math.cos(kat)) / dlugosc,
      y: b + b * Math.sin(kat) + (o * a * Math.sin(kat)) / dlugosc,
    });
    const elipsa = wPoczatku("kolo", 2 * a, 2 * b);

    for (const strona of [1, -1]) {
      expect(ksztalt.trafiony(elipsa, oddalony(29.9 * strona), 10)).toBe(true);
      expect(ksztalt.trafiony(elipsa, oddalony(30.1 * strona), 10)).toBe(false);
    }
  });

  it.each<Figura>(["prostokat", "kolo"])("płaski kształt (%s) trafia się jak odcinek", (figura) => {
    const plaski = wPoczatku(figura, 1000, 0);

    expect(ksztalt.trafiony(plaski, { x: 400, y: 30 }, 10)).toBe(true);
    expect(ksztalt.trafiony(plaski, { x: 400, y: 31 }, 10)).toBe(false);
    expect(ksztalt.trafiony(plaski, { x: 1031, y: 0 }, 10)).toBe(false);
  });

  it("koło wielkości tablicy trafia się tak samo dokładnie", () => {
    const wielkie = wPoczatku("kolo", 1_000_000_000, 1_000_000_000);
    const skos = 500_000_000 * (1 - Math.SQRT1_2);

    expect(ksztalt.trafiony(wielkie, { x: skos, y: skos }, 10)).toBe(true);
    expect(ksztalt.trafiony(wielkie, { x: skos + 25, y: skos + 25 }, 10)).toBe(false);
  });
});

it("przesunięcie i skalowanie zmieniają miejsce i boki, a nie grubość", () => {
  const element = ksztaltMiedzy("a", "prostokat", STYL, { x: 100, y: 100 }, { x: 201, y: 300 });

  expect(ksztalt.przesun(element, 5, -7)).toEqual({ ...element, x: 105, y: 93 });
  expect(ksztalt.skaluj(element, 1.5, 0, { x: 0, y: 100 })).toEqual({
    ...element, x: 150, y: 100, szerokosc: 152, wysokosc: 0,
  });
});

describe("miejsce na obrysie", () => {
  const { najblizszeMiejsce, punkt } = ksztalt.cel!;

  it.each<[string, Figura, number, number, { x: number; y: number }]>([
    ["bok prostokąta z zewnątrz", "prostokat", 250, -30, { x: 0.25, y: 0 }],
    ["bok prostokąta od środka", "prostokat", 980, 300, { x: 1, y: 0.5 }],
    ["róg prostokąta", "prostokat", 1010, 640, { x: 1, y: 1 }],
    ["skraj elipsy", "kolo", -40, 300, { x: 0, y: 0.5 }],
    ["góra elipsy od środka", "kolo", 500, 20, { x: 0.5, y: 0 }],
  ])("%s", (_, figura, x, y, miejsce) => {
    const najblizsze = najblizszeMiejsce(wPoczatku(figura, 1000, 600), { x, y });
    expect(najblizsze.x).toBeCloseTo(miejsce.x, 6);
    expect(najblizsze.y).toBeCloseTo(miejsce.y, 6);
  });

  it("w płaskim kształcie jest liczbą, a nie dzieleniem przez zero", () => {
    const plaski = wPoczatku("prostokat", 1000, 0);
    const miejsce = najblizszeMiejsce(plaski, { x: 250, y: 30 });

    expect(miejsce.x).toBe(0.25);
    expect(miejsce.y).toBeGreaterThanOrEqual(0);
    expect(miejsce.y).toBeLessThanOrEqual(1);
    expect(punkt(plaski, miejsce)).toEqual({ x: 250, y: 0 });
  });
});

it.each<[Figura, boolean]>([["prostokat", true], ["kolo", false]])(
  "wypełniony kształt (%s) łapie się w środku, a w rogu tylko prostokąt",
  (figura, wRogu) => {
    const element = { ...wPoczatku(figura, 1000, 600), wypelnienie: "#99b3ff" };

    expect(ksztalt.trafiony(element, { x: 500, y: 300 }, 10)).toBe(true);
    expect(ksztalt.trafiony(element, { x: 60, y: 60 }, 10)).toBe(wRogu);
  },
);

it("kształt bez obrysu ma wąski brzeg, choć pamięta grubość", () => {
  const styl = { ...STYL, grubosc: 200, bezObrysu: true, wypelniony: true, kolorWypelnienia: "#99b3ff" };
  const element = ksztaltMiedzy("a", "prostokat", styl, { x: 0, y: 0 }, { x: 100, y: 0 });

  expect(element).toMatchObject({ grubosc: 200, wypelnienie: "#99b3ff" });
  expect(element.kolor).toBeUndefined();
  expect(ksztalt.obrys(element)).toEqual({ x0: -5, y0: -5, x1: 105, y1: 5 });
});
