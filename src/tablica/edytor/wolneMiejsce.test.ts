/** Testy przesuwania tablicy tak, żeby karetka nie była pod panelem, za brzegiem okna ani pod klawiaturą telefonu. */
import { describe, expect, it } from "vitest";
import { drogaDoWolnego } from "./wolneMiejsce";

const karetka = (x: number, y: number) => ({ x0: x, y0: y, x1: x, y1: y + 32 });

describe("na komputerze pasek stoi z lewej, a lista osób z prawej", () => {
  const OKNO = { x0: 0, y0: 0, x1: 1280, y1: 720 };
  const PANELE = {
    pasekNarzedzi: { x0: 16, y0: 150, x1: 72, y1: 570 },
    listaOsob: { x0: 1000, y0: 80, x1: 1264, y1: 300 },
    przyblizanie: { x0: 1120, y0: 656, x1: 1264, y1: 704 },
  };

  it.each([
    ["widoczna zostaje", karetka(600, 400), { dx: 0, dy: 0 }],
    ["pod nagłówkiem", karetka(600, 50), { dx: 0, dy: -30 }],
    ["pod paskiem", karetka(60, 400), { dx: -28, dy: 0 }],
    ["za prawym brzegiem", karetka(1300, 400), { dx: 44, dy: 0 }],
    ["za dolnym brzegiem", karetka(600, 700), { dx: 0, dy: 36 }],
    ["obok listy osób", karetka(1100, 200), { dx: 124, dy: 0 }],
    ["pod listą osób zostaje", karetka(1100, 310), { dx: 0, dy: 0 }],
    ["na przyciskach przybliżania", karetka(1150, 650), { dx: 0, dy: 42 }],
  ])("%s", (_opis, gdzie, droga) => {
    expect(drogaDoWolnego(gdzie, OKNO, PANELE)).toEqual(droga);
  });
});

describe("na telefonie pasek leży na dole, a lista osób pod nagłówkiem", () => {
  const PANELE = {
    pasekNarzedzi: { x0: 8, y0: 780, x1: 382, y1: 836 },
    listaOsob: { x0: 8, y0: 72, x1: 382, y1: 120 },
    przyblizanie: { x0: 230, y0: 724, x1: 374, y1: 772 },
  };

  it("bez klawiatury omija pasek i listę", () => {
    const okno = { x0: 0, y0: 0, x1: 390, y1: 844 };
    expect(drogaDoWolnego(karetka(100, 770), okno, PANELE)).toEqual({ dx: 0, dy: 770 + 32 - (780 - 16) });
    expect(drogaDoWolnego(karetka(100, 100), okno, PANELE)).toEqual({ dx: 0, dy: -28 });
    expect(drogaDoWolnego(karetka(300, 710), okno, PANELE), "nad przyciskami przybliżania").toEqual({ dx: 0, dy: 34 });
  });

  it("klawiatura zasłania dół okna, a przewinięcie strony przez telefon przesuwa jego widoczną część", () => {
    expect(drogaDoWolnego(karetka(100, 600), { x0: 0, y0: 0, x1: 390, y1: 508 }, PANELE)).toEqual({ dx: 0, dy: 632 - 484 });
    expect(drogaDoWolnego(karetka(100, 210), { x0: 0, y0: 200, x1: 390, y1: 708 }, PANELE)).toEqual({ dx: 0, dy: -14 });
  });

  it("gdy miejsca nie starcza, ważniejszy jest dół, przy którym się pisze", () => {
    expect(drogaDoWolnego(karetka(100, 100), { x0: 0, y0: 0, x1: 390, y1: 150 }, PANELE)).toEqual({ dx: 0, dy: 6 });
  });
});
