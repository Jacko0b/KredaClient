/** Testy podziału pamięci na bitmapy: kiedy limit nic nie zmienia, kto traci pierwszy i czy suma zawsze się mieści. */
import { expect, it } from "vitest";
import { LIMIT_PIKSELI, podzielLimit, poPolowieniach, type Zapotrzebowanie } from "./wielkoscBitmap";

const plik = (width: number, height: number, polowienia = 0): Zapotrzebowanie => ({ wymiary: { width, height }, polowienia });

function podziel(...pliki: Zapotrzebowanie[]) {
  const podzial = podzielLimit(new Map(pliki.entries()));
  const suma = pliki.reduce((razem, { wymiary }, i) => {
    const { width, height } = poPolowieniach(wymiary, podzial.get(i)!);
    return razem + width * height;
  }, 0);
  return { polowienia: [...podzial.values()], suma };
}

it("gdy wszystko się mieści, każda bitmapa ma wielkość potrzebną na ekranie", () => {
  expect(podziel(plik(8000, 6250), plik(4000, 3000, 2)).polowienia).toEqual([0, 2]);
  expect(podziel().polowienia).toEqual([]);
});

it("gdy brakuje miejsca, zmniejsza największe, a mniejszych nie rusza", () => {
  const { polowienia, suma } = podziel(plik(8000, 6250), plik(8000, 6250), plik(1600, 1200));
  expect(polowienia).toEqual([1, 1, 0]);
  expect(suma).toBeLessThanOrEqual(LIMIT_PIKSELI);
});

it("mieści się w limicie także przy tysiącach plików i przy plikach o boku jednego piksela", () => {
  const pliki = Array.from({ length: 5000 }, (_, i) => (i % 2 ? plik(8000, 6250) : plik(50_000_000, 1)));
  expect(podziel(...pliki).suma).toBeLessThanOrEqual(LIMIT_PIKSELI);
});
