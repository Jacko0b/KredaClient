/** Testy podziału na kawałki: które widać, który rząd jest zapasem i co idzie najpierw. */
import { expect, it } from "vitest";
import { kawalkiZZapasem, obrysKawalka } from "./kawalki";

it("najpierw są kawałki widoczne, od środka obszaru, a potem jeden rząd zapasu", () => {
  const kawalki = kawalkiZZapasem({ x0: 8000, y0: 0, x1: 30000, y1: 7200 });

  expect(kawalki.slice(0, 3)).toEqual([{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 0 }]);
  expect(kawalki).toHaveLength(5 * 3);
  expect(kawalki).toEqual(expect.arrayContaining([{ x: -1, y: -1 }, { x: 3, y: 1 }]));
});

it("po ujemnej stronie środka tablicy numery są ujemne", () => {
  expect(kawalkiZZapasem({ x0: -1, y0: -10241, x1: -1, y1: -10241 })[0]).toEqual({ x: -1, y: -2 });
  expect(obrysKawalka({ x: -1, y: 0 })).toEqual({ x0: -10240, y0: 0, x1: -1, y1: 10239 });
});
