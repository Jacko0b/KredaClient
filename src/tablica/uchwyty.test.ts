/** Testy uchwytów ramki: ile ich widać przy różnych wymiarach i gdzie dają się złapać. */
import { describe, expect, it } from "vitest";
import type { Obrys, Punkt } from "./geometria";
import { liniaRamki, trafiaWUchwyt, uchwytyRamki, type Uchwyt } from "./uchwyty";

/** Obrys, którego ramka ma podane wymiary w pikselach ekranu. Piksel to jedna jednostka. */
const zRamka = (szerokosc: number, wysokosc: number): Obrys => ({ x0: 0, y0: 0, x1: szerokosc - 16, y1: wysokosc - 16 });
const PRAWY_DOLNY: Uchwyt = { x: 1, y: 1 };

it.each([
  ["duża ramka", 88, 88, 8],
  ["środki tylko na długich bokach", 88, 87, 6],
  ["same rogi", 87, 44, 4],
  ["pozioma linia", 210, 20, 2],
  ["pionowa linia", 20, 210, 2],
  ["mały element", 43, 43, 1],
])("%s %i×%i ma tyle uchwytów: %i", (_, szerokosc, wysokosc, ile) => {
  const obrys = zRamka(szerokosc, wysokosc);
  expect(uchwytyRamki(obrys, obrys, 1)).toHaveLength(ile);
  const powiekszony = { x0: 0, y0: 0, x1: obrys.x1 * 10, y1: obrys.y1 * 10 };
  expect(uchwytyRamki(powiekszony, powiekszony, 10), "liczą się piksele ekranu").toHaveLength(ile);
});

it("na osi, na której nie ma czego skalować, uchwytów nie ma, a kropka nie ma żadnego", () => {
  const gruba = zRamka(200, 100);
  expect(uchwytyRamki(gruba, { x0: 40, y0: 40, x1: 140, y1: 40 }, 1)).toEqual([{ x: -1, y: 0 }, { x: 1, y: 0 }]);
  expect(uchwytyRamki(gruba, { x0: 40, y0: 40, x1: 40, y1: 40 }, 1)).toEqual([]);
});

describe("pole uchwytu", () => {
  const trafia = (obrys: Obrys, punkt: Punkt, promien: number, uchwyt = PRAWY_DOLNY) =>
    trafiaWUchwyt(punkt, uchwyt, liniaRamki(obrys, 1), promien);

  it("przy dużej ramce sięga na promień w każdą stronę", () => {
    const obrys = { x0: 0, y0: 0, x1: 200, y1: 200 }; // linia ramki w 207
    expect(trafia(obrys, { x: 197, y: 217 }, 10)).toBe(true);
    expect(trafia(obrys, { x: 196, y: 207 }, 10)).toBe(false);
    expect(trafia(obrys, { x: 218, y: 207 }, 10)).toBe(false);
  });

  it("przy małej ramce zostawia środek do przesuwania i wychodzi na zewnątrz", () => {
    const obrys = { x0: 0, y0: 0, x1: 34, y1: 34 }; // linia ramki od -7 do 41
    expect(trafia(obrys, { x: 17, y: 17 }, 22)).toBe(false);
    expect(trafia(obrys, { x: 32, y: 32 }, 22)).toBe(false);
    expect(trafia(obrys, { x: 33, y: 33 }, 22)).toBe(true);
    expect(trafia(obrys, { x: 76, y: 76 }, 22)).toBe(true);
  });

  it("wzdłuż boku sięga na promień od środka", () => {
    const obrys = { x0: 0, y0: 0, x1: 200, y1: 200 };
    const prawy: Uchwyt = { x: 1, y: 0 };
    expect(trafia(obrys, { x: 207, y: 110 }, 10, prawy)).toBe(true);
    expect(trafia(obrys, { x: 207, y: 111 }, 10, prawy)).toBe(false);
  });
});
