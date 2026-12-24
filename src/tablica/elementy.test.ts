/** Testy pamięci elementów: kolejność, wybieranie obszaru i to, co trzeba po zmianie narysować od nowa. */
import { expect, it } from "vitest";
import { Elementy } from "./elementy";
import { kreska, kreskaZPunktow } from "./rodzaje/kreska";

const kropka = (id: string, x: number) =>
  kreskaZPunktow(id, { kolor: "#000000", grubosc: 20, krycie: 100 }, [{ x, y: 0 }]);
const WSZEDZIE = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 };

it("zmiana nie rusza kolejności elementów", () => {
  const elementy = new Elementy();
  elementy.wykonaj([{ operacja: "dodaj", element: kropka("a", 0) }, { operacja: "dodaj", element: kropka("b", 0) }]);

  elementy.wykonaj([{ operacja: "zmien", element: kropka("a", 50) }]);

  expect(elementy.wObszarze(WSZEDZIE).map(({ id }) => id)).toEqual(["a", "b"]);
});

it("podaje tylko elementy, które zachodzą na obszar", () => {
  const elementy = new Elementy();
  elementy.wykonaj([{ operacja: "dodaj", element: kropka("a", 0) }, { operacja: "dodaj", element: kropka("b", 500) }]);

  expect(elementy.wObszarze({ x0: 5, y0: 0, x1: 100, y1: 10 })).toEqual([kropka("a", 0)]);
});

it("po przesunięciu elementu zmieniony obszar obejmuje stare i nowe miejsce", () => {
  const elementy = new Elementy();
  elementy.wykonaj([{ operacja: "dodaj", element: kropka("a", 0) }]);

  const { nowe, zmieniony } = elementy.wykonaj([{ operacja: "zmien", element: kreska.przesun(kropka("a", 0), 100, 0) }]);

  expect(nowe.size).toBe(0);
  expect(zmieniony).toEqual({ x0: -10, y0: -10, x1: 110, y1: 10 });
});

it("nowy element wystarczy dorysować, a dodany ponownie trzeba odświeżyć", () => {
  const elementy = new Elementy();
  const element = kropka("a", 0);

  expect(elementy.wykonaj([{ operacja: "dodaj", element }])).toEqual({ nowe: new Set([element]), zmieniony: null });
  expect(elementy.wykonaj([{ operacja: "dodaj", element }])).toEqual({
    nowe: new Set(),
    zmieniony: { x0: -10, y0: -10, x1: 10, y1: 10 },
  });
});

it("usunięcie nieznanego elementu niczego nie zmienia", () => {
  expect(new Elementy().wykonaj([{ operacja: "usun", id: "a" }])).toEqual({ nowe: new Set(), zmieniony: null });
});
