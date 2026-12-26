/** Testy spisu kawałków: granice, ujemne numery i rzeczy tak duże, że mają jeden wspólny wpis. */
import { beforeEach, expect, it } from "vitest";
import { WSZYSTKO, type Obrys } from "./geometria";
import { SpisKawalkow } from "./spisKawalkow";

const BOK = 10240;
const pas = (x0: number, x1: number): Obrys => ({ x0, y0: 0, x1, y1: 10 });

let spis: SpisKawalkow<string>;
beforeEach(() => {
  spis = new SpisKawalkow();
});

it("znajduje to, co leży w tych samych kawałkach co obszar, każdą rzecz raz", () => {
  spis.dodaj("na granicy", pas(-1, 0));
  spis.dodaj("w zerowym", pas(5, 9));
  spis.dodaj("w sąsiednim", pas(BOK, BOK + 5));

  expect([...spis.wPoblizu(pas(-20, -10))]).toEqual(["na granicy"]);
  expect([...spis.wPoblizu(pas(-20, 20))]).toEqual(["na granicy", "w zerowym"]);
  expect(spis.wPoblizu(WSZYSTKO)).toHaveLength(3);
});

it("rzecz w ponad 64 kawałkach jest w pobliżu każdego obszaru i może leżeć poza każdym kawałkiem", () => {
  spis.dodaj("w 64", pas(0, 64 * BOK - 1));
  spis.dodaj("w 65", pas(0, 64 * BOK));

  expect([...spis.wPoblizu(pas(-20, -10))]).toEqual(["w 65"]);
  expect([...spis.poza(Array.from({ length: 65 }, (_, x) => ({ x, y: 0 })))]).toEqual(["w 65"]);
});

it("usunięta rzecz znika ze wszystkich kawałków", () => {
  for (const obrys of [pas(-1, BOK), pas(0, 100 * BOK)]) {
    spis.dodaj("rzecz", obrys);
    spis.usun("rzecz", obrys);
  }

  expect(spis.wPoblizu(WSZYSTKO).size).toBe(0);
  expect(spis.poza([]).size).toBe(0);
});
