/** Testy przejścia: droga z bliska i z daleka, dojście dokładnie do celu, zatrzymanie i ograniczony ruch. */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PODAZANIE, SKOK, utworzPrzejscie, wyznaczDroge } from "./przejscie";
import { miejsceNaTablicy, type Widok } from "./widok";

const SRODEK = { x: 300, y: 400 }; // okno 600×800, przekątna 1000 px
const widok = (x: number, przyblizenie = 1): Widok => ({ x, y: 0, przyblizenie });

let ograniczonyRuch = false;
beforeEach(() => {
  ograniczonyRuch = false;
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: ograniczonyRuch }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("z bliska środek idzie po prostej z obecnego miejsca, a przybliżenie zmienia się w stałym stosunku", () => {
  const od = widok(0);
  const cel = widok(2000, 4);
  const droga = wyznaczDroge(od, cel, SRODEK);
  const srodek = (z: Widok) => miejsceNaTablicy(z, SRODEK);

  expect(droga(0)).toEqual(od);
  expect(droga(0.5).przyblizenie).toBe(2);
  expect(srodek(droga(0.5)).x).toBeCloseTo((srodek(od).x + srodek(cel).x) / 2);
  expect(droga(1)).toBe(cel);
});

it("z daleka droga zaczyna się 1,5 przekątnej ekranu od celu, po stronie, z której przychodzę", () => {
  const cel = widok(1_000_000_000);

  expect(wyznaczDroge(widok(0), cel, SRODEK)(0).x).toBeCloseTo(cel.x - 15_000);
  expect(wyznaczDroge(widok(2_000_000_000), cel, SRODEK)(0).x).toBeCloseTo(cel.x + 15_000);
});

function zacznij() {
  const pokaz = vi.fn();
  const poDojsciu = vi.fn();
  const przejscie = utworzPrzejscie(pokaz, poDojsciu);
  const cel = widok(2000);
  przejscie.zacznij(wyznaczDroge(widok(0), cel, SRODEK), SKOK);
  return { przejscie, pokaz, poDojsciu, cel, gdzie: () => pokaz.mock.lastCall![0].x };
}

it("zwalnia przed celem i po 300 ms staje dokładnie w nim", () => {
  const { przejscie, pokaz, poDojsciu, cel, gdzie } = zacznij();

  vi.advanceTimersByTime(150);
  expect(gdzie()).toBeGreaterThan(1500);
  expect(poDojsciu).not.toHaveBeenCalled();
  vi.advanceTimersByTime(170); // z ostatnią klatką
  expect(pokaz).toHaveBeenLastCalledWith(cel);
  const klatki = pokaz.mock.calls.length;
  vi.advanceTimersByTime(1000);

  expect(pokaz).toHaveBeenCalledTimes(klatki);
  expect(poDojsciu).toHaveBeenCalledTimes(1);
  expect(przejscie.zatrzymaj()).toBe(false);
});

it("zatrzymane zostaje w bieżącym miejscu, a nowe zastępuje poprzednie", () => {
  const { przejscie, pokaz, poDojsciu, gdzie } = zacznij();
  vi.advanceTimersByTime(100);
  const tutaj = gdzie();
  expect(przejscie.zatrzymaj()).toBe(true);
  vi.advanceTimersByTime(1000);
  expect(gdzie()).toBe(tutaj);
  expect(poDojsciu).not.toHaveBeenCalled();

  przejscie.zacznij(wyznaczDroge(widok(tutaj), widok(5000), SRODEK), SKOK);
  vi.advanceTimersByTime(100);
  przejscie.zacznij(wyznaczDroge(widok(gdzie()), widok(0), SRODEK), SKOK);
  vi.advanceTimersByTime(1000);
  expect(pokaz).toHaveBeenLastCalledWith(widok(0));
  expect(poDojsciu).toHaveBeenCalledTimes(1);
});

it("podążanie nie hamuje: w połowie czasu jest w połowie drogi", () => {
  const pokaz = vi.fn();
  utworzPrzejscie(pokaz, vi.fn()).zacznij(wyznaczDroge(widok(0), widok(3000), SRODEK), PODAZANIE);

  for (const czas of [48, 48, 48]) {
    const przed = pokaz.mock.lastCall![0].x;
    vi.advanceTimersByTime(czas);
    expect(pokaz.mock.lastCall![0].x - przed).toBeCloseTo((3000 * czas) / 150);
  }
});

it("przy ograniczonym ruchu jest w celu od razu", () => {
  ograniczonyRuch = true;
  const { pokaz, poDojsciu, cel } = zacznij();

  expect(pokaz.mock.calls).toEqual([[cel]]);
  expect(poDojsciu).toHaveBeenCalledTimes(1);
});
