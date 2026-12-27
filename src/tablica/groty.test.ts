/** Testy grotów kilku elementów: kiedy są wspólne i co zmienia wybór w panelu. */
import { expect, it } from "vitest";
import { wspolneGroty, zmianyGrotow } from "./groty";
import { kreskaZPunktow } from "./rodzaje/kreska";
import { strzalkaMiedzy, type Groty } from "./rodzaje/strzalka";

const STYL = { kolor: "#000000", grubosc: 30, krycie: 100 };
const zGrotami = (id: string, groty: Groty) => strzalkaMiedzy(id, groty, STYL, { x: 0, y: 0 }, { x: 100, y: 0 });
const KRESKA = kreskaZPunktow("k", STYL, [{ x: 0, y: 0 }]);

it("mówi, jakie groty są wspólne, a przy innych elementach i bez żadnego milczy", () => {
  expect(wspolneGroty([zGrotami("a", "oba"), zGrotami("b", "oba")])).toBe("oba");
  expect(wspolneGroty([zGrotami("a", "brak"), zGrotami("b", "oba")])).toBe("rozne");
  expect(wspolneGroty([zGrotami("a", "oba"), KRESKA])).toBeNull();
  expect(wspolneGroty([])).toBeNull();
});

it("zmienia tylko strzałki, które mają inne groty", () => {
  const [a, b] = [zGrotami("a", "brak"), zGrotami("b", "oba")];

  expect(zmianyGrotow([a, b], "oba")).toEqual([{ operacja: "zmien", element: { ...a, groty: "oba" } }]);
  expect(zmianyGrotow([b], "oba")).toEqual([]);
});
