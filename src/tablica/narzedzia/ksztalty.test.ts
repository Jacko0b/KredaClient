/** Testy narzędzi prostokąt i koło: próg, Shift, odświeżany obszar i to, co trafia na tablicę. */
import { expect, it, vi } from "vitest";
import { kolo, prostokat } from "./ksztalty";
import type { Otoczenie } from "./narzedzie";

const STYL = { kolor: "#ff0000", grubosc: 20, krycie: 100 };

/** Piksel ma na tablicy 10, więc próg przeciągnięcia to 50. */
function przygotuj() {
  const pokazNaZywo = vi.fn<Otoczenie["pokazNaZywo"]>();
  const wykonaj = vi.fn<Otoczenie["wykonaj"]>();
  const otoczenie = { styl: STYL, dlugoscNaTablicy: (piksele: number) => piksele * 10, pokazNaZywo, wykonaj };
  return { otoczenie: otoczenie as unknown as Otoczenie, pokazNaZywo, wykonaj };
}

it("po puszczeniu dodaje kształt, który było widać, i sprząta po sobie", () => {
  const { otoczenie, pokazNaZywo, wykonaj } = przygotuj();
  const narzedzie = kolo(otoczenie);

  narzedzie.nacisnieto({ x: 1000, y: 1000, nacisk: 100 });
  narzedzie.przesunieto([{ x: 900, y: 900 }, { x: 700, y: 1200, nacisk: 900 }]);
  const [widoczny] = pokazNaZywo.mock.lastCall![0];
  narzedzie.puszczono();

  expect(widoczny).toEqual({
    id: expect.any(String), rodzaj: "ksztalt", figura: "kolo", x: 700, y: 1000, szerokosc: 300, wysokosc: 200, ...STYL,
  });
  expect(pokazNaZywo.mock.lastCall![0]).toEqual([]);
  expect(wykonaj.mock.calls).toEqual([[[[{ operacja: "dodaj", element: widoczny }]]]]);
});

it("odświeża też miejsce, z którego kształt się wycofał", () => {
  const { otoczenie, pokazNaZywo } = przygotuj();
  const narzedzie = prostokat(otoczenie);

  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.przesunieto([{ x: 500, y: 400 }]);
  narzedzie.przesunieto([{ x: 100, y: 100 }]);

  expect(pokazNaZywo.mock.lastCall![1]).toEqual({ x0: -10, y0: -10, x1: 510, y1: 410 });
});

it("kliknięcie i powrót w pobliże początku nic nie dodają", () => {
  const { otoczenie, pokazNaZywo, wykonaj } = przygotuj();
  const narzedzie = prostokat(otoczenie);

  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.przesunieto([{ x: 30, y: 40 }]);
  narzedzie.puszczono();
  expect(pokazNaZywo).not.toHaveBeenCalled();

  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.przesunieto([{ x: 500, y: 400 }]);
  narzedzie.przesunieto([{ x: 10, y: 10 }]);
  narzedzie.puszczono();
  expect(pokazNaZywo.mock.lastCall![0]).toEqual([]);
  expect(wykonaj).not.toHaveBeenCalled();
});

it("po przerwanym ruchu następny zaczyna od nowa", () => {
  const { otoczenie, wykonaj } = przygotuj();
  const narzedzie = prostokat(otoczenie);

  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.przesunieto([{ x: 500, y: 400 }]);
  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.puszczono();

  expect(wykonaj).not.toHaveBeenCalled();
});

it.each([
  ["w prawo i w dół", { x: 300, y: 100 }, { x: 0, y: 0 }],
  ["w lewo i w górę", { x: -100, y: -300 }, { x: -300, y: -300 }],
  ["w lewo, prosto", { x: -300, y: 0 }, { x: -300, y: 0 }],
  ["w górę, prosto", { x: 0, y: -300 }, { x: 0, y: -300 }],
])("Shift daje kwadrat o dłuższym boku: %s", (_, wskaznik, rog) => {
  const { otoczenie, pokazNaZywo } = przygotuj();
  const narzedzie = prostokat(otoczenie);

  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.przesunieto([{ ...wskaznik, shift: true }]);

  expect(pokazNaZywo.mock.lastCall![0]).toMatchObject([{ ...rog, szerokosc: 300, wysokosc: 300 }]);
});
