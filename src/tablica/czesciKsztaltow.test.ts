/** Testy kolorów kilku kształtów: co pokazuje panel i co zmienia wybór w nim. */
import { expect, it } from "vitest";
import { rozneCzesci, zmianyKsztaltow } from "./czesciKsztaltow";
import { kreskaZPunktow } from "./rodzaje/kreska";
import { ksztaltMiedzy } from "./rodzaje/ksztalt";

const STYL = { kolor: "#000000", grubosc: 30, krycie: 100 };
const wKolorze = (id: string, kolor: string) =>
  ksztaltMiedzy(id, "prostokat", { ...STYL, kolor }, { x: 0, y: 0 }, { x: 100, y: 100 });
const KRESKA = kreskaZPunktow("k", STYL, [{ x: 0, y: 0 }]);
const naCzerwono = (czesci: object) => ({ ...czesci, kolor: "#ff0000" });

it("podaje każde połączenie kolorów raz, od najniższego, i pomija kreski", () => {
  const elementy = [wKolorze("a", "#ff0000"), KRESKA, wKolorze("b", "#000000"), wKolorze("c", "#ff0000")];

  expect(rozneCzesci(elementy)).toEqual([{ kolor: "#ff0000" }, { kolor: "#000000" }]);
  expect(rozneCzesci([KRESKA])).toEqual([]);
});

it("zmienia tylko kształty, które mają inne kolory", () => {
  const [czarny, czerwony] = [wKolorze("a", "#000000"), wKolorze("b", "#ff0000")];

  expect(zmianyKsztaltow([czarny, KRESKA, czerwony], naCzerwono)).toEqual([
    { operacja: "zmien", element: { ...czarny, kolor: "#ff0000" } },
  ]);
  expect(zmianyKsztaltow([KRESKA, czerwony], naCzerwono)).toEqual([]);
});
