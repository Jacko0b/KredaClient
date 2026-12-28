/** Testy rodzaju „tekst”: rozmieszczenie wierszy, oczekiwanie na czcionkę, obrys, trafianie i skalowanie. */
import { expect, it } from "vitest";
import { WSZYSTKO } from "../geometria";
import { atrapaPisma } from "../pismo.atrapa";
import { tekst, type Tekst } from "./tekst";

const TEKST: Tekst = {
  id: "a", rodzaj: "tekst", x: 1000, y: 2000, szerokosc: 360, wysokosc: 648,
  fragmenty: [{ tekst: "abc\nde", rozmiar: 240, kolor: "#000000" }],
};

function narysuj(element: Tekst, gotowa = true) {
  const { ctx, napisane } = atrapaPisma();
  tekst.narysuj(ctx, element, WSZYSTKO, { znajdzBitmape: () => undefined, czcionkaGotowa: () => gotowa });
  return napisane;
}

it("rysuje wiersze jeden pod drugim, a dopóki nie ma czcionki, nie rysuje nic", () => {
  const linia = 2000 + 1.063 * 240;
  expect(narysuj(TEKST)).toEqual([
    { tekst: "abc", x: 1000, y: linia, skala: 2.4, kolor: "#000000" },
    { tekst: "de", x: 1000, y: linia + 324, skala: 2.4, kolor: "#000000" },
  ]);
  expect(narysuj(TEKST, false)).toEqual([]);
});

it("fragmenty w jednym wierszu stoją obok siebie na wspólnej linii", () => {
  const maly = { tekst: "ab", rozmiar: 100, kolor: "#ff0000" };
  const napisane = narysuj({ ...TEKST, fragmenty: [maly, { ...maly, tekst: "c", rozmiar: 200 }] });
  expect(napisane.map(({ x }) => x)).toEqual([1000, 1100]);
  expect(napisane[0].y).toBe(napisane[1].y);
});

it("obrys ma zapas na wystające litery, a trafia się w cały prostokąt, także między literami", () => {
  expect(tekst.obrys(TEKST)).toEqual({ x0: 976, y0: 1976, x1: 1384, y1: 2672 });
  const trafiony = (x: number, y: number) => tekst.trafiony(TEKST, { x, y }, 0);
  expect([trafiony(1350, 2600), trafiony(1400, 2100)]).toEqual([true, false]);
});

it("skaluje litery razem z prostokątem, ale nie do zera, chyba że skala jest zerowa", () => {
  const wzgledem = { x: 0, y: 0 };
  expect(tekst.skaluj(TEKST, 1.5, 1.5, wzgledem)).toEqual({
    ...TEKST, x: 1500, y: 3000, szerokosc: 540, wysokosc: 972, fragmenty: [{ ...TEKST.fragmenty[0], rozmiar: 360 }],
  });
  expect(tekst.skaluj(TEKST, 0.0001, 0.0001, wzgledem)).toMatchObject({ fragmenty: [{ rozmiar: 1 }], szerokosc: 2 });
  expect(tekst.skaluj(TEKST, 0, 0, wzgledem)).toMatchObject({ szerokosc: 0, wysokosc: 0 });
});
