/** Testy krzywej: końce, brak załamań, obrys i dokładność łamanej, którą się ją rysuje. */
import { describe, expect, it } from "vitest";
import { odleglosc } from "./geometria";
import { lamana, luki, type PunktLinii } from "./krzywa";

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

describe("łamana", () => {
  it("z jednego punktu zostaje w miejscu, a z dwóch jest odcinkiem", () => {
    expect(lamana([punkt(5, 6)], 1)).toEqual([punkt(5, 6), punkt(5, 6)]);
    expect(lamana([punkt(0, 0), punkt(1000, 500, 20)], 1)).toEqual([punkt(0, 0), punkt(1000, 500, 20)]);
  });

  it("nie wychodzi poza prostokąt punktów ani poza zakres ich grubości", () => {
    for (const { x, y, promien } of lamana(ZYGZAK, 0.1)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(400);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(300);
      expect(promien).toBeGreaterThanOrEqual(5);
      expect(promien).toBeLessThanOrEqual(20);
    }
  });

  it("odchodzi od łuku najwyżej o podaną dokładność", () => {
    const [od, sterujacy, cel] = [punkt(0, 0), punkt(500, 0), punkt(500, 500)];
    const linia = lamana([od, sterujacy, cel], 2);
    // Środek odcinka łamanej leży od łuku najdalej.
    const dokladna = lamana([od, sterujacy, cel], 0.001);
    linia.slice(1).forEach(({ x, y }, i) => {
      const srodek = { x: (x + linia[i].x) / 2, y: (y + linia[i].y) / 2 };
      expect(Math.min(...dokladna.map((miejsce) => odleglosc(miejsce, srodek)))).toBeLessThanOrEqual(2.1);
    });
  });
});
