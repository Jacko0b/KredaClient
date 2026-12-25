/** Testy krzywej: końce, brak załamań, obrys i podział na odcinki, którymi się ją rysuje. */
import { describe, expect, it } from "vitest";
import { nachodza, odleglosc, otoczenie, type Obrys } from "./geometria";
import { luki, podzielNaOdcinki, type PunktLinii } from "./krzywa";

const punkt = (x: number, y: number, promien = 10): PunktLinii => ({ x, y, promien });
const ZYGZAK = [punkt(0, 0, 5), punkt(300, 0, 20), punkt(300, 300, 8), punkt(50, 100, 15), punkt(400, 80, 10)];

describe("łuki", () => {
  it("zaczynają się w pierwszym punkcie, kończą w ostatnim i stykają bez przerw", () => {
    const zygzak = luki(ZYGZAK);

    expect(zygzak).toHaveLength(3);
    expect(zygzak[0].od).toEqual(ZYGZAK[0]);
    expect(zygzak.at(-1)!.cel).toEqual(ZYGZAK.at(-1));
    zygzak.slice(1).forEach(({ od }, i) => expect(od).toEqual(zygzak[i].cel));
  });

  it("w miejscu styku biegną w tę samą stronę", () => {
    const zygzak = luki(ZYGZAK);

    zygzak.slice(1).forEach(({ od, sterujacy }, i) => {
      const przed = Math.atan2(od.y - zygzak[i].sterujacy.y, od.x - zygzak[i].sterujacy.x);
      expect(Math.atan2(sterujacy.y - od.y, sterujacy.x - od.x)).toBeCloseTo(przed);
    });
  });
});

describe("podział na odcinki", () => {
  it("jeden punkt daje odcinek bez długości, a dwa jeden prosty", () => {
    const konce = (punkty: PunktLinii[]) => podzielNaOdcinki(luki(punkty), 1).map(({ od, cel }) => [od, cel]);

    expect(konce([punkt(5, 6)])).toEqual([[punkt(5, 6), punkt(5, 6)]]);
    expect(konce([punkt(0, 0), punkt(1000, 500, 20)])).toEqual([[punkt(0, 0), punkt(1000, 500, 20)]]);
  });

  it("nie wychodzi poza prostokąt punktów ani poza zakres ich grubości", () => {
    for (const { cel } of podzielNaOdcinki(luki(ZYGZAK), 0.1)) {
      expect(cel.x).toBeGreaterThanOrEqual(0);
      expect(cel.x).toBeLessThanOrEqual(400);
      expect(cel.y).toBeGreaterThanOrEqual(0);
      expect(cel.y).toBeLessThanOrEqual(300);
      expect(cel.promien).toBeGreaterThanOrEqual(5);
      expect(cel.promien).toBeLessThanOrEqual(20);
    }
  });

  it("odchodzi od łuku najwyżej o podaną dokładność", () => {
    const luk = luki([punkt(0, 0), punkt(500, 0), punkt(500, 500)]);
    // Środek odcinka leży od łuku najdalej.
    const dokladne = podzielNaOdcinki(luk, 0.001);
    for (const { od, cel } of podzielNaOdcinki(luk, 2)) {
      const srodek = { x: (od.x + cel.x) / 2, y: (od.y + cel.y) / 2 };
      expect(Math.min(...dokladne.map((odcinek) => odleglosc(odcinek.cel, srodek)))).toBeLessThanOrEqual(2.1);
    }
  });

  it("w obszarze daje te same odcinki co bez niego, a pomija tylko leżące poza nim", () => {
    const obszar = otoczenie({ x: 290, y: 150 }, 40);
    const wszystkie = podzielNaOdcinki(luki(ZYGZAK), 0.1);
    const wybrane = podzielNaOdcinki(luki(ZYGZAK), 0.1, obszar);

    const obok = wszystkie.filter((odcinek) => !wybrane.some(({ od }) => od.x === odcinek.od.x && od.y === odcinek.od.y));
    expect(wybrane.length).toBeGreaterThan(0);
    expect(wybrane.length + obok.length).toBe(wszystkie.length);
    for (const { od, cel } of obok) expect(nachodza(prostokat(od, cel), obszar)).toBe(false);
  });

  it("ogromny łuk dzieli dokładnie tylko tam, gdzie przechodzi przez obszar", () => {
    const daleko = 1_000_000_000;
    const luk = luki([punkt(-daleko, daleko), punkt(0, -daleko), punkt(daleko, daleko)]); // wierzchołek w (0, 0)
    const odcinki = podzielNaOdcinki(luk, 0.5, otoczenie({ x: 0, y: 0 }, 10_000));

    expect(odcinki.length).toBeLessThan(10);
    expect(Math.min(...odcinki.map(({ od }) => odleglosc(od, { x: 0, y: 0 })))).toBeLessThan(1);
  });
});

function prostokat(od: PunktLinii, cel: PunktLinii): Obrys {
  return { x0: Math.min(od.x, cel.x), y0: Math.min(od.y, cel.y), x1: Math.max(od.x, cel.x), y1: Math.max(od.y, cel.y) };
}
