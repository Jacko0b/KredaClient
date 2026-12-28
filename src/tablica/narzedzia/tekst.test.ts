/** Testy narzędzia „Tekst”: co otwiera kliknięcie, a czego nie robi przeciągnięcie. */
import { expect, it, vi } from "vitest";
import type { ElementTablicy } from "../rodzaje";
import { tekst } from "./tekst";

const napis = (id: string) => ({ id, rodzaj: "tekst" }) as ElementTablicy;
const kreska = { id: "k", rodzaj: "kreska" } as ElementTablicy;

function przygotuj(trafione: ElementTablicy[] = []) {
  const pisz = vi.fn();
  return { pisz, narzedzie: tekst({ dlugoscNaTablicy: (piksele) => piksele * 10, trafione: () => trafione, pisz }) };
}

it("kliknięcie zaczyna nowy tekst dopiero po puszczeniu, także po drgnięciu do 5 px", () => {
  const { pisz, narzedzie } = przygotuj([kreska]);
  narzedzie.nacisnieto({ x: 100, y: 200 });
  narzedzie.przesunieto([{ x: 150, y: 200 }]);
  expect(pisz).not.toHaveBeenCalled();
  narzedzie.puszczono();
  expect(pisz).toHaveBeenCalledExactlyOnceWith({ x: 100, y: 200 }, undefined);
});

it("przeciągnięcie nic nie otwiera, nawet gdy wróci na start", () => {
  const { pisz, narzedzie } = przygotuj();
  narzedzie.nacisnieto({ x: 100, y: 200 });
  narzedzie.przesunieto([{ x: 160, y: 200 }]);
  narzedzie.przesunieto([{ x: 100, y: 200 }]);
  narzedzie.puszczono();
  expect(pisz).not.toHaveBeenCalled();
});

it("kliknięcie w teksty otwiera najwyższy, nawet zasłonięty kreską", () => {
  const { pisz, narzedzie } = przygotuj([napis("dolny"), napis("gorny"), kreska]);
  narzedzie.nacisnieto({ x: 1, y: 2 });
  narzedzie.puszczono();
  expect(pisz).toHaveBeenCalledExactlyOnceWith({ x: 1, y: 2 }, napis("gorny"));
});
