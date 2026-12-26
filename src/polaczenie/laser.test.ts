/** Testy wysyłania śladu lasera: tempo, sklejanie części i osobne linie. */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { wysylanieSladu } from "./laser";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("wysyła co 50 ms: części jednej linii razem, a każdą nową linię osobno", () => {
  const wyslij = vi.fn();
  const swieci = wysylanieSladu(wyslij);
  const punkt = (x: number, y = 0) => ({ x, y });

  swieci([punkt(0)]);
  swieci([punkt(0), punkt(10)]);
  swieci([punkt(10), punkt(10, 5)]);
  swieci([punkt(500)]);
  expect(wyslij).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(100);

  expect(wyslij.mock.calls).toEqual([
    [{ x: 0, y: 0, przesuniecia: [] }],
    [{ x: 0, y: 0, przesuniecia: [[10, 0], [0, 5]] }],
    [{ x: 500, y: 0, przesuniecia: [] }],
  ]);
});

it("naciśnięcie w miejscu, gdzie skończył się poprzedni ślad, wysyła osobno przed dalszym ruchem", () => {
  const wyslij = vi.fn();
  const swieci = wysylanieSladu(wyslij);
  const punkt = (x: number) => ({ x, y: 0 });

  swieci([punkt(0)]);
  swieci([punkt(0), punkt(10)]);
  swieci([punkt(10)]);
  swieci([punkt(10), punkt(20)]);
  swieci([punkt(20), punkt(30)]);
  vi.advanceTimersByTime(150);

  expect(wyslij.mock.calls).toEqual([
    [{ x: 0, y: 0, przesuniecia: [] }],
    [{ x: 0, y: 0, przesuniecia: [[10, 0]] }],
    [{ x: 10, y: 0, przesuniecia: [] }],
    [{ x: 10, y: 0, przesuniecia: [[10, 0], [10, 0]] }],
  ]);
});
