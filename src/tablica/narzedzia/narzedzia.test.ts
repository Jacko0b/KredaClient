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

it("ołówek zgłasza do odświeżenia tylko okolicę nowych punktów i miejsce, od którego odchodzą", () => {
  const { otoczenie } = przygotuj();
  const pokazNaZywo = vi.fn();
  const narzedzie = olowek({ ...otoczenie, pokazNaZywo });

  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.przesunieto([{ x: 1000, y: 0 }]);
  narzedzie.przesunieto([{ x: 1100, y: 50 }]);

  expect(pokazNaZywo).toHaveBeenLastCalledWith(expect.anything(), { x0: 985, y0: -15, x1: 1115, y1: 65 });
});

it("ołówek po samym kliknięciu zostawia kropkę", () => {
  const { elementy, otoczenie } = przygotuj();
  const narzedzie = olowek(otoczenie);

  narzedzie.nacisnieto({ x: 7, y: 8 });
  narzedzie.puszczono();

  expect(elementy.wObszarze(WSZEDZIE)).toMatchObject([{ x: 7, y: 8, przesuniecia: [] }]);
});

it("ołówek dzieli kreskę za długą dla protokołu na części, które się stykają", () => {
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
