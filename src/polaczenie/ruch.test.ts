/** Testy kresek rysowanych na żywo: podział mojej na części i składanie cudzej, także gdy część przepadnie. */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { kreskaZPunktow, punktyKreski, type PunktKreski } from "../tablica/rodzaje/kreska";
import type { CzescKreski } from "./protokol";
import { RuchInnych, wysylanieKreski } from "./ruch";

const STYL = { kolor: "#f76c00", grubosc: 40, krycie: 50 };
const kreska = (...punkty: PunktKreski[]) => kreskaZPunktow("a", STYL, punkty);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("wysyła od razu początek, a potem co 50 ms tylko nowe punkty", () => {
  const wyslij = vi.fn();
  const rysuje = wysylanieKreski(wyslij);

  rysuje(kreska({ x: 0, y: 0 }));
  rysuje(kreska({ x: 0, y: 0 }, { x: 10, y: 0 }));
  rysuje(kreska({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }));
  vi.advanceTimersByTime(50);
  rysuje(kreska({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }, { x: 20, y: 5 }));
  vi.advanceTimersByTime(50);
  expect(wyslij.mock.calls).toEqual([
    [{ id: "a", x: 0, y: 0, przesuniecia: [], ...STYL }],
    [{ id: "a", x: 0, y: 0, przesuniecia: [[10, 0], [0, 5]], ...STYL }],
    [{ id: "a", x: 10, y: 5, przesuniecia: [[10, 0]], ...STYL }],
  ]);

  rysuje(kreska({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }, { x: 20, y: 5 }, { x: 30, y: 5 }));
  rysuje(undefined);
  vi.advanceTimersByTime(1000);
  expect(wyslij, "po puszczeniu idzie już tylko gotowa kreska").toHaveBeenCalledTimes(3);
});

function odbiorca() {
  const pokaz = vi.fn();
  const ruch = new RuchInnych(pokaz);
  const widoczne = () => pokaz.mock.lastCall?.[0] ?? [];
  return { ruch, pokaz, widoczne };
}

it("składa części w tę samą linię, a w miejscu zgubionej prowadzi prostą", () => {
  const { ruch, pokaz, widoczne } = odbiorca();
  const czesc = (x: number, ...przesuniecia: CzescKreski["przesuniecia"]): CzescKreski =>
    ({ id: "a", x, y: 0, przesuniecia, ...STYL });

  ruch.dopisz(1, czesc(0, [0, 0, 300], [100, 0, 500]));
  ruch.dopisz(1, czesc(100, [100, 0, 600]));
  ruch.dopisz(1, czesc(500, [100, 0, 700])); // część od 200 do 500 przepadła

  const punkty = punktyKreski(widoczne()[0]).map(({ x, nacisk }) => [x, nacisk]);
  expect(punkty.at(-1)).toEqual([600, 700]);
  expect([...new Set(punkty.map(([x]) => x))]).toEqual([0, 100, 200, 500, 600]);
  expect(pokaz.mock.lastCall![1], "odświeża się też łącząca prosta").toEqual({ x0: 180, y0: -20, x1: 620, y1: 20 });
});

it("kreska znika, gdy jest gotowa, gdy autor wyszedł i po 10 sekundach bez nowych punktów", () => {
  const { ruch, widoczne } = odbiorca();
  const dopisz = (karta: number, id: string) => ruch.dopisz(karta, { id, x: 0, y: 0, przesuniecia: [], ...STYL });
  const idWidocznych = () => widoczne().map(({ id }: { id: string }) => id);
  dopisz(1, "gotowa");
  dopisz(2, "autor wyszedl");
  dopisz(1, "porzucona");
  dopisz(1, "rysowana");

  ruch.usun(["gotowa", "nieznana"]);
  ruch.zostawTylko([1, 3]);
  expect(idWidocznych()).toEqual(["porzucona", "rysowana"]);

  vi.advanceTimersByTime(9000);
  dopisz(1, "rysowana");
  vi.advanceTimersByTime(1000);
  expect(idWidocznych()).toEqual(["rysowana"]);
});
