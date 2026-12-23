/** Testy usuwania zbędnych punktów: prosta, zakręt, zmiana grubości i cofanie się po tej samej linii. */
import { expect, it } from "vitest";
import { usunZbednePunkty } from "./uproszczenie";

type PunktLinii = { x: number; y: number; promien?: number };
const uprosc = (punkty: PunktLinii[]) => usunZbednePunkty(punkty, ({ promien = 10 }) => promien, 2);

it("z prostej zostawia końce", () => {
  const prosta = Array.from({ length: 20 }, (_, i) => ({ x: i * 10, y: i % 2 }));

  expect(uprosc(prosta)).toEqual([prosta[0], prosta[19]]);
});

it("zostawia zakręt", () => {
  const zakret = [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }, { x: 100, y: 100 }];

  expect(uprosc(zakret)).toEqual([zakret[0], zakret[2], zakret[4]]);
});

it("na prostej zostawia punkty, w których zmienia się grubość", () => {
  const linia = [0, 50, 100, 150, 200].map((x) => ({ x, y: 0, promien: x === 100 ? 20 : 10 }));

  expect(uprosc(linia)).toEqual([linia[0], linia[1], linia[2], linia[3], linia[4]]);
});

it("zostawia koniec, od którego linia zawróciła", () => {
  const tamIZPowrotem = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 20, y: 0 }];

  expect(uprosc(tamIZPowrotem)).toEqual(tamIZPowrotem);
});

it("pojedynczy punkt zostaje, a powtórzony znika ze środka", () => {
  const punkt = { x: 5, y: 5 };

  expect(uprosc([punkt])).toEqual([punkt]);
  expect(uprosc([punkt, punkt, punkt])).toEqual([punkt, punkt]);
});
