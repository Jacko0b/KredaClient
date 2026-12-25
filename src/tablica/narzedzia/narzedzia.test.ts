/** Testy ołówka i gumki na prawdziwych elementach, bez płótna i zdarzeń przeglądarki. */
import { expect, it, vi } from "vitest";
import { Elementy, type Zmiana } from "../elementy";
import type { ElementTablicy } from "../rodzaje";
import { kreskaZPunktow, punktyKreski } from "../rodzaje/kreska";
import { gumka } from "./gumka";
import { NAJWIECEJ_PUNKTOW, olowek } from "./olowek";

const STYL = { kolor: "#f76c00", grubosc: 30, krycie: 100 };
const WSZEDZIE = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 };

function przygotuj() {
  const elementy = new Elementy();
  const zmiany: Zmiana[][] = [];
  const naZywo: ElementTablicy[][] = [];
  const otoczenie = {
    styl: STYL,
    dlugoscNaTablicy: (piksele: number) => piksele * 10,
    trafione: elementy.trafione.bind(elementy),
    przesunWidok: () => {},
    pokazNaZywo: (pokazane: ElementTablicy[]) => void naZywo.push(pokazane),
    wykonaj(nowe: Zmiana[]) {
      elementy.wykonaj({ id: crypto.randomUUID(), zmiany: nowe });
      zmiany.push(nowe);
    },
  };
  return { elementy, zmiany, naZywo, otoczenie };
}

it("ołówek pokazuje kreskę na żywo, a po puszczeniu dodaje ją bez zbędnych punktów", () => {
  const { elementy, zmiany, naZywo, otoczenie } = przygotuj();
  const narzedzie = olowek(otoczenie);

  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.przesunieto([{ x: 100, y: 0 }, { x: 200, y: 0 }]);
  expect(naZywo.at(-1)).toMatchObject([{ przesuniecia: [[100, 0], [100, 0]], ...STYL }]);
  expect(zmiany).toEqual([]);
  narzedzie.puszczono();

  expect(naZywo.at(-1)).toEqual([]);
  expect(elementy.wObszarze(WSZEDZIE)).toMatchObject([{ rodzaj: "kreska", x: 0, y: 0, przesuniecia: [[200, 0]] }]);
});

it("ołówek zgłasza do odświeżenia tylko nowe punkty i koniec linii, który przez nie zmienia kształt", () => {
  const { otoczenie } = przygotuj();
  const pokazNaZywo = vi.fn();
  const narzedzie = olowek({ ...otoczenie, pokazNaZywo });

  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.przesunieto([{ x: 500, y: 0 }, { x: 1000, y: 0 }, { x: 1050, y: 0 }]);
  narzedzie.przesunieto([{ x: 1100, y: 50 }]);

  expect(pokazNaZywo).toHaveBeenLastCalledWith(expect.anything(), { x0: 485, y0: -15, x1: 1115, y1: 65 });
});

it("ołówek pomija punkty bliżej niż 3 px, ale kończy linię tam, gdzie puszczono wskaźnik", () => {
  const { elementy, naZywo, otoczenie } = przygotuj();
  const narzedzie = olowek(otoczenie);

  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.przesunieto([{ x: 10, y: 0 }, { x: 20, y: 10 }, { x: 30, y: 0 }, { x: 40, y: 0 }]);
  expect(naZywo.at(-1)).toMatchObject([{ przesuniecia: [[30, 0]] }]);
  narzedzie.puszczono();

  expect(elementy.wObszarze(WSZEDZIE)).toMatchObject([{ x: 0, y: 0, przesuniecia: [[40, 0]] }]);
});

it("ołówek zachowuje bliski punkt, gdy pen zmienił w nim grubość linii", () => {
  const { naZywo, otoczenie } = przygotuj();
  const narzedzie = olowek(otoczenie);

  narzedzie.nacisnieto({ x: 0, y: 0, nacisk: 100 });
  narzedzie.przesunieto([{ x: 10, y: 0, nacisk: 110 }, { x: 20, y: 0, nacisk: 900 }]);

  expect(naZywo.at(-1)).toMatchObject([{ przesuniecia: [[0, 0, 100], [20, 0, 900]] }]);
});

it("ołówek po samym kliknięciu zostawia kropkę", () => {
  const { elementy, otoczenie } = przygotuj();
  const narzedzie = olowek(otoczenie);

  narzedzie.nacisnieto({ x: 7, y: 8 });
  narzedzie.puszczono();

  expect(elementy.wObszarze(WSZEDZIE)).toMatchObject([{ x: 7, y: 8, przesuniecia: [] }]);
});

it("ołówek dzieli kreskę za długą dla protokołu na części, które stykają się w środku odcinka", () => {
  const { elementy, otoczenie } = przygotuj();
  const narzedzie = olowek(otoczenie);
  const zygzak = Array.from({ length: 2 * NAJWIECEJ_PUNKTOW }, (_, i) => ({ x: i * 10, y: (i % 2) * 500 }));

  narzedzie.nacisnieto(zygzak[0]);
  narzedzie.przesunieto(zygzak.slice(1));
  narzedzie.puszczono();

  const czesci = elementy
    .wObszarze(WSZEDZIE)
    .flatMap((element) => (element.rodzaj === "kreska" ? [punktyKreski(element)] : []));
  expect(czesci).toHaveLength(3);
  czesci.forEach((punkty) => expect(punkty.length).toBeLessThanOrEqual(NAJWIECEJ_PUNKTOW));
  expect(czesci[1][0]).toEqual(czesci[0].at(-1));
  expect(czesci[2][0]).toEqual(czesci[1].at(-1));
  expect(czesci[2].at(-1)).toMatchObject(zygzak.at(-1)!);
  const [przed, po] = [czesci[0].at(-2)!, czesci[1][1]];
  expect(czesci[1][0]).toMatchObject({ x: (przed.x + po.x) / 2, y: (przed.y + po.y) / 2 });
  expect(czesci.flatMap((punkty, i) => punkty.slice(i === 0 ? 0 : 1, i === 2 ? undefined : -1))).toEqual(
    zygzak.map((punkt) => expect.objectContaining(punkt)),
  );
});

it("gumka usuwa element przecięty szybkim ruchem między dwoma punktami, a inne zostawia", () => {
  const { elementy, zmiany, otoczenie } = przygotuj();
  const przecieta = kreskaZPunktow("a", STYL, [{ x: 0, y: 0 }, { x: 5000, y: 0 }]);
  const daleka = kreskaZPunktow("b", STYL, [{ x: 0, y: 9000 }, { x: 5000, y: 9000 }]);
  const dodane: Zmiana[] = [{ operacja: "dodaj", element: przecieta }, { operacja: "dodaj", element: daleka }];
  elementy.wykonaj({ id: "lista", zmiany: dodane });
  const narzedzie = gumka(otoczenie);

  narzedzie.nacisnieto({ x: 2000, y: -3000 });
  expect(zmiany).toEqual([]);
  narzedzie.przesunieto([{ x: 2000, y: 3000 }]);

  expect(zmiany).toEqual([[{ operacja: "usun", id: "a" }]]);
  expect(elementy.wObszarze(WSZEDZIE)).toEqual([daleka]);
});
