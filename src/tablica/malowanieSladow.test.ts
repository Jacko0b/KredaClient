/** Testy podziału śladu lasera na odcinki o jednej grubości. */
import { expect, it } from "vitest";
import { luki } from "./krzywa";
import { odcinkiRownejGrubosci } from "./malowanieSladow";

const odcinki = (...promienie: number[]) =>
  odcinkiRownejGrubosci(luki(promienie.map((promien, i) => ({ x: i * 100, y: 0, promien }))), 18);

it("linię w pełnym świetle maluje jednym odcinkiem", () => {
  expect(odcinki(0.5, 0.5, 0.5, 0.5, 0.5)).toMatchObject([{ grubosc: 18, czesci: { length: 3 } }]);
});

it("między punktami o bardzo różnym wieku grubość rośnie po trochu i bez przerw", () => {
  const wynik = odcinki(0, 0.5);

  const grubosci = wynik.map(({ grubosc }) => grubosc);
  grubosci.slice(1).forEach((grubosc, i) => {
    expect(grubosc).toBeGreaterThan(grubosci[i]);
    expect(grubosc - grubosci[i]).toBeLessThanOrEqual(1);
  });
  expect(grubosci.at(-1)).toBeGreaterThan(17);
  const czesci = wynik.flatMap((odcinek) => odcinek.czesci);
  czesci.slice(1).forEach(({ od }, i) => expect(od).toEqual(czesci[i].cel));
  expect(czesci.at(-1)!.cel.x).toBe(100);
});

it("zgasłej linii nie maluje", () => {
  expect(odcinki(0, 0, 0)).toEqual([]);
});
