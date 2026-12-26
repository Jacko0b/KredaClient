/** Testy widoków: jak często i w jakiej postaci wychodzi mój oraz którą kartę osoby wybiera pamięć cudzych. */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WidokiInnych, wysylanieWidoku } from "./widoki";

const widok = (x: number, temu = 0) => ({ x, y: 0, szerokosc: 200, wysokosc: 100, przyblizenie: 1, temu });
const obszar = (x: number) => ({ x0: x, y0: 0, x1: x + 200, y1: 100 });

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("wysyła w całkowitych liczbach, najwyżej co 100 ms, a ostatni widok zawsze", () => {
  const wyslij = vi.fn();
  const moj = wysylanieWidoku(wyslij);
  moj.wyslijObecny();
  vi.advanceTimersByTime(100);
  expect(wyslij, "nie ma jeszcze widoku").not.toHaveBeenCalled();

  moj.poDzialaniu({ x0: 0.4, y0: -0.6, x1: 0.5, y1: 99.6, przyblizenie: 1.5 });
  moj.poDzialaniu({ ...obszar(1), przyblizenie: 1 });
  moj.poDzialaniu({ ...obszar(2), przyblizenie: 1 });
  vi.advanceTimersByTime(1000);

  expect(wyslij.mock.calls).toEqual([[{ x: 0, y: -1, szerokosc: 1, wysokosc: 100, przyblizenie: 1.5, temu: 0 }], [widok(2, 100)]]);
});

it("wybiera kartę z najświeższym działaniem, a nie z ostatnio przysłanym widokiem", () => {
  const widoki = new WidokiInnych();
  const ola = { konto: 1, nick: "ola", kolor: 0 };
  widoki.zastap([{ karta: 1, ...ola, widok: widok(10, 5000) }, { karta: 2, ...ola, widok: widok(20, 3000) }, { karta: 3, ...ola }]);
  expect(widoki.obszarOsoby(1)).toEqual(obszar(20));

  widoki.zmien(1, widok(30));
  widoki.zmien(3, widok(40, 60_000)); // wróciła po zerwaniu sieci
  widoki.zmien(2, widok(60));
  widoki.zmien(1, widok(30)); // w tej samej milisekundzie, ale później
  widoki.zmien(9, widok(50)); // nieznanej karty nie ma do kogo przypisać
  expect(widoki.obszarOsoby(1)).toEqual(obszar(30));
  expect(widoki.obszarOsoby(2)).toBeUndefined();

  widoki.zastap([{ karta: 3, ...ola, widok: widok(40, 60_000) }]);
  expect(widoki.obszarOsoby(1)).toEqual(obszar(40));
});

it.each<[string, Record<number, { za?: number } | null>, number | undefined]>([
  ["za nikim nie podąża", { 2: {} }, 2],
  ["idzie za kimś, kto idzie za jeszcze kimś", { 2: { za: 3 }, 3: { za: 4 }, 4: {} }, 4],
  ["idzie za mną", { 2: { za: 1 } }, undefined],
  ["idzie za kimś, kto idzie za mną", { 2: { za: 3 }, 3: { za: 1 } }, undefined],
  ["jest w kółku beze mnie", { 2: { za: 3 }, 3: { za: 4 }, 4: { za: 3 } }, undefined],
  ["idzie za kimś, kogo nie ma", { 2: { za: 9 } }, 2],
  ["idzie za kimś, kto nie podał widoku", { 2: { za: 3 }, 3: null }, 2],
])("źródło podążania za osobą, która %s", (_, osoby, zrodlo) => {
  const widoki = new WidokiInnych();
  widoki.zastap(
    Object.entries(osoby).map(([konto, za]) => ({
      karta: 10 * Number(konto), konto: Number(konto), nick: konto, kolor: 0, widok: za ? { ...widok(Number(konto)), ...za } : undefined,
    })),
  );
  expect(widoki.obszarZrodla(2, 1)).toEqual(zrodlo && obszar(zrodlo));
});

it("o tym, za kim idzie osoba, decyduje karta, w której ostatnio coś zrobiła", () => {
  const widoki = new WidokiInnych();
  const ola = { konto: 2, nick: "ola", kolor: 0 };
  widoki.zastap([
    { karta: 1, ...ola, widok: { ...widok(10, 5000), za: 3 } },
    { karta: 2, ...ola, widok: widok(20, 3000) },
    { karta: 3, konto: 3, nick: "ewa", kolor: 1, widok: widok(30) },
  ]);
  expect(widoki.obszarZrodla(2, 1)).toEqual(obszar(20));

  widoki.zmien(1, { ...widok(10), za: 3 });
  expect(widoki.obszarZrodla(2, 1)).toEqual(obszar(30));
});
