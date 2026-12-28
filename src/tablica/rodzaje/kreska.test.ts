/** Testy kreski: zapis punktów z naciskiem, obrys, trafianie, przesuwanie i praca przy skrajnych współrzędnych. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { najblizszaCzesc, WSZYSTKO, type Obrys } from "../geometria";
import { luki } from "../krzywa";
import { kreska, kreskaZPunktow, promienLinii, punktyKreski, type Kreska } from "./kreska";

// Działa jak zwykle, a testy liczą wywołania. Śledzenie całego modułu wielokrotnie wydłużyłoby podział łuków.
vi.mock("../geometria", async (oryginal) => {
  const geometria = await oryginal<typeof import("../geometria")>();
  return { ...geometria, najblizszaCzesc: vi.fn(geometria.najblizszaCzesc) };
});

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

describe("rysowanie fragmentu", () => {
  // W prawo na wysokości 0 i z powrotem na wysokości 1000.
  const PUNKTY = [
    ...[0, 100, 200, 300, 400, 500].map((x) => ({ x, y: 0 })),
    ...[500, 400, 300, 200, 100, 0].map((x) => ({ x, y: 1000 })),
  ];
  const LUKI = luki(PUNKTY.map((punkt) => ({ ...punkt, promien: 20 })));

  function narysujElement(element: Kreska, obszar: Obrys) {
    const ctx = {
      ...{ beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), closePath: vi.fn(), fill: vi.fn(), stroke: vi.fn() },
      ...{ arc: vi.fn(), quadraticCurveTo: vi.fn(), getTransform: () => ({ a: 0.1 }) },
    };
    kreska.narysuj(ctx as never, element, obszar, {} as never);
    return ctx;
  }

  const narysuj = (obszar: Obrys, nacisk?: number) =>
    narysujElement(kreskaZPunktow("a", STYL, PUNKTY.map((punkt) => ({ ...punkt, nacisk }))), obszar);

  it("cała linia to wszystkie łuki krzywej, jednym ciągiem", () => {
    const ctx = narysuj(WSZYSTKO);

    expect(ctx.quadraticCurveTo.mock.calls).toEqual(
      LUKI.map(({ sterujacy, cel }) => [sterujacy.x, sterujacy.y, cel.x, cel.y]),
    );
    expect(ctx.moveTo.mock.calls).toEqual([[0, 0]]);
  });

  it("rysuje tylko łuki sięgające obszaru, a po przerwie zaczyna od początku następnego", () => {
    const ctx = narysuj({ x0: 190, y0: -100, x1: 210, y1: 1100 });

    expect(ctx.quadraticCurveTo.mock.calls).toEqual([
      [100, 0, 150, 0],
      [200, 0, 250, 0],
      [300, 0, 350, 0],
      [300, 1000, 250, 1000],
      [200, 1000, 150, 1000],
      [100, 1000, 0, 1000],
    ]);
    expect(ctx.moveTo.mock.calls).toEqual([[0, 0], [350, 1000]]);
  });

  it("liczy się też grubość linii, która sięga obszaru z boku", () => {
    expect(narysuj({ x0: 0, y0: 20, x1: 500, y1: 30 }).quadraticCurveTo).toHaveBeenCalled();
    expect(narysuj({ x0: 0, y0: 21, x1: 400, y1: 30 }).quadraticCurveTo.mock.calls).not.toContainEqual([200, 0, 250, 0]);
  });

  it("linia pena zaczyna się w pierwszym punkcie i kończy w ostatnim", () => {
    const kola = narysuj(WSZYSTKO, 1000).arc.mock.calls;

    expect(kola[0].slice(0, 3)).toEqual([0, 0, 20]);
    expect(kola.at(-1)!.slice(0, 3)).toEqual([0, 1000, 20]);
  });

  it("gdy pierwsze przesunięcie z naciskiem nie jest zerowe, jego nacisk ma też początek linii", () => {
    const bezZerowego: Kreska = {
      ...{ id: "a", rodzaj: "kreska", x: 0, y: 0, ...STYL },
      przesuniecia: [[100, 0, 0], [100, 0, 1000]],
    };

    const [[x, y, promien]] = narysujElement(bezZerowego, WSZYSTKO).arc.mock.calls;

    expect([x, y, promien]).toEqual([0, 0, promienLinii(40, 0)]);
  });
});

it("przesuwa całą kreskę i nie rusza pierwotnej", () => {
  const element = kreskaZPunktow("a", STYL, [{ x: 0, y: 0 }, { x: 10, y: 20 }]);

  const przesunieta = kreska.przesun(element, 100, -50);

  expect(punktyKreski(przesunieta)).toEqual([{ x: 100, y: -50 }, { x: 110, y: -30 }]);
  expect(element.x).toBe(0);
});

describe("skalowanie", () => {
  it("zmienia miejsca punktów, a grubość i nacisk zostawia", () => {
    const element = kreskaZPunktow("a", STYL, [{ x: 100, y: 100, nacisk: 300 }, { x: 200, y: 140, nacisk: 700 }]);

    const wieksza = kreska.skaluj(element, 2, 0.5, { x: 0, y: 100 });

    expect(wieksza).toEqual(
      kreskaZPunktow("a", STYL, [{ x: 200, y: 100, nacisk: 300 }, { x: 400, y: 120, nacisk: 700 }]),
    );
    expect(element.x).toBe(100);
  });

  it("błędy zaokrągleń nie sumują się wzdłuż kreski", () => {
    const punkty = Array.from({ length: 1001 }, (_, x) => ({ x, y: 0 }));

    const mniejsza = kreska.skaluj(kreskaZPunktow("a", STYL, punkty), 0.4, 1, { x: 0, y: 0 });

    expect(punktyKreski(mniejsza).at(-1)).toMatchObject({ x: 400, y: 0 });
  });
});

describe("kreska z największą liczbą punktów i skrajnymi współrzędnymi", () => {
  const DALEKO = 1_000_000_000;
  const EKRAN = { x0: -20_000, y0: -12_000, x1: 20_000, y1: 12_000 };
  // Przy 5000 łuków to najwyżej cztery odcinki na łuk. Bez granicy byłoby ich kilkadziesiąt tysięcy.
  const NAJWIECEJ_ODCINKOW = 20_000;

  const naroznik = (i: number) => ({ x: i % 2 ? DALEKO : -DALEKO, y: i % 4 < 2 ? DALEKO : -DALEKO });
  const KSZTALTY: [string, (i: number) => { x: number; y: number }][] = [
    ["po narożnikach", naroznik],
    // Każdy łuk ma wierzchołek na ekranie, a jego końce leżą daleko poza nim.
    ["z wierzchołkami na ekranie", (i) => ({ x: (i % 4) * 500 + (i % 2 ? DALEKO : -DALEKO), y: i % 2 ? 0 : (i % 7) * 1000 })],
    ["od środka ekranu", (i) => (i % 2 ? naroznik((i - 1) / 2) : { x: i, y: -i })],
    // Bez skrajnych współrzędnych, ale z największą liczbą odcinków: wszystkie łuki leżą w całości na ekranie.
    ["po całym ekranie", (i) => ({ x: Math.round(20_000 * Math.sin(i * 2.1)), y: Math.round(12_000 * Math.cos(i * 1.7)) })],
  ];
  const przypadki = KSZTALTY.flatMap(([ksztalt, miejsce]) =>
    [undefined, 700].map((nacisk) => {
      const punkty = Array.from({ length: 5000 }, (_, i) => ({ ...miejsce(i), nacisk }));
      return { ksztalt, nacisk, element: kreskaZPunktow("a", STYL, punkty) };
    }),
  );

  beforeEach(() => void vi.mocked(najblizszaCzesc).mockClear());

  it.each(przypadki)("rysuje się z ograniczonej liczby odcinków: $ksztalt, nacisk $nacisk", ({ element }) => {
    const ctx = {
      ...{ beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), closePath: vi.fn(), fill: vi.fn(), stroke: vi.fn() },
      ...{ arc: vi.fn(), quadraticCurveTo: vi.fn(), getTransform: () => ({ a: 0.05 }) },
    };

    kreska.narysuj(ctx as never, element, EKRAN, {} as never);

    const odcinki = ctx.arc.mock.calls.length + ctx.quadraticCurveTo.mock.calls.length;
    expect(odcinki).toBeGreaterThan(0);
    expect(odcinki).toBeLessThanOrEqual(NAJWIECEJ_ODCINKOW);
  });

  it.each(przypadki)("trafianie sprawdza ograniczoną liczbę odcinków: $ksztalt, nacisk $nacisk", ({ element }) => {
    for (const punkt of [{ x: 0, y: 0 }, { x: 3000, y: 5000 }]) kreska.trafiony(element, punkt, 200);

    expect(vi.mocked(najblizszaCzesc).mock.calls.length).toBeLessThanOrEqual(2 * NAJWIECEJ_ODCINKOW);
  });
});
