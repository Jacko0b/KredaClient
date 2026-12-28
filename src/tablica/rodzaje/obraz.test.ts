/** Testy rodzaju „obraz”: rysowanie z plikiem i bez niego, trafianie oraz skalowanie. */
import { expect, it, vi } from "vitest";
import { WSZYSTKO } from "../geometria";
import { obraz, type Obraz } from "./obraz";

const OBRAZ: Obraz = { id: "a", rodzaj: "obraz", skrot: "s", x: 100, y: 200, szerokosc: 2000, wysokosc: 1000 };

it("bez pliku rysuje pole, a z plikiem sam obraz, w tym samym prostokącie", () => {
  const ctx = { fillRect: vi.fn(), drawImage: vi.fn() };
  obraz.narysuj(ctx as never, OBRAZ, WSZYSTKO, { znajdzBitmape: () => undefined, czcionkaGotowa: () => true });
  expect(ctx.fillRect).toHaveBeenCalledExactlyOnceWith(100, 200, 2000, 1000);

  const bitmapa = {} as ImageBitmap;
  obraz.narysuj(ctx as never, OBRAZ, WSZYSTKO, { znajdzBitmape: () => bitmapa, czcionkaGotowa: () => true });
  expect(ctx.drawImage).toHaveBeenCalledExactlyOnceWith(bitmapa, 100, 200, 2000, 1000);
  expect(ctx.fillRect).toHaveBeenCalledOnce();
});

it("trafia w cały prostokąt i tuż obok niego", () => {
  const trafiony = (x: number, y: number) => obraz.trafiony(OBRAZ, { x, y }, 60);
  expect([trafiony(1000, 700), trafiony(50, 700), trafiony(30, 700), trafiony(1000, 1270)]).toEqual([true, true, false, false]);
});

it("skaluje się względem punktu, ale żaden bok nie znika, chyba że skala jest zerowa", () => {
  const wzgledem = { x: 0, y: 0 };
  expect(obraz.skaluj(OBRAZ, 1.5, 1.5, wzgledem)).toEqual({ ...OBRAZ, x: 150, y: 300, szerokosc: 3000, wysokosc: 1500 });
  expect(obraz.skaluj({ ...OBRAZ, wysokosc: 1 }, 0.1, 0.1, wzgledem)).toMatchObject({ szerokosc: 200, wysokosc: 1 });
  expect(obraz.skaluj(OBRAZ, 0, 0, wzgledem)).toMatchObject({ szerokosc: 0, wysokosc: 0 });
});
