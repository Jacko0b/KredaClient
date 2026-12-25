/** Testy usuwania zbędnych punktów: prosta, zakręt, zygzak, zmiana grubości i cofanie się po tej samej linii. */
import { expect, it } from "vitest";
import { najblizszaCzesc, odleglosc } from "./geometria";
import { lamana, naOdcinku } from "./krzywa";
import { usunZbednePunkty } from "./uproszczenie";

type PunktLinii = { x: number; y: number; promien?: number };
const uprosc = (punkty: PunktLinii[]) => usunZbednePunkty(punkty, ({ promien = 10 }) => promien, 2);

it("z prostej zostawia końce", () => {
  const prosta = Array.from({ length: 20 }, (_, i) => ({ x: i * 10, y: i % 2 }));

  expect(uprosc(prosta)).toEqual([prosta[0], prosta[19]]);
});

/** Największa odległość krzywej ze wszystkich punktów od krzywej z tych, które zostały. */
function roznicaKrzywych(wszystkie: PunktLinii[], zostaly: PunktLinii[]): number {
  const krzywa = (punkty: PunktLinii[]) => lamana(punkty.map(({ x, y, promien = 10 }) => ({ x, y, promien })), 0.01);
  const [poczatek, ...dalsze] = krzywa(zostaly);
  const odleglosci = krzywa(wszystkie).map((punkt) => {
    let od = poczatek;
    let najblizej = Infinity;
    for (const cel of dalsze) {
      najblizej = Math.min(najblizej, odleglosc(punkt, naOdcinku(od, cel, najblizszaCzesc(punkt, od, cel))));
      od = cel;
    }
    return najblizej;
  });
  return Math.max(...odleglosci);
}

it.each<[string, PunktLinii[]]>([
  ["kąt prosty", Array.from({ length: 201 }, (_, i) => ({ x: Math.min(i, 100) * 30, y: Math.max(i - 100, 0) * 30 }))],
  ["zygzak", Array.from({ length: 321 }, (_, i) => ({ x: i * 10, y: Math.abs((i % 80) - 40) * 40 }))],
])("%s ma po uproszczeniu ten sam kształt i dużo mniej punktów", (_, linia) => {
  const zostaly = uprosc(linia);

  expect(zostaly.length).toBeLessThan(linia.length / 2);
  expect(roznicaKrzywych(linia, zostaly)).toBeLessThan(3); // tolerancja 2 i błąd zamiany krzywych na łamane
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
