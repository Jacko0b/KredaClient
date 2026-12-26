/** Testy kresek rysowanych na żywo: podział mojej na części i składanie cudzej, także gdy część przepadnie. */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NAJWIECEJ_PUNKTOW_KARTY } from "../tablica/limity";
import { kreskaZPunktow, punktyKreski, type Kreska, type PunktKreski } from "../tablica/rodzaje/kreska";
import type { CzescKreski } from "./protokol";
import { NAJWIECEJ_KRESEK_KARTY, RuchInnych, wysylanieKreski } from "./ruch";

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

const czesc = (x: number, ...przesuniecia: CzescKreski["przesuniecia"]): CzescKreski =>
  ({ id: "a", x, y: 0, przesuniecia, ...STYL });

it.each<[string, PunktKreski[]]>([
  ["myszy", [0, 100, 250, 300, 450].map((x) => ({ x, y: x % 200 }))],
  ["pena", [0, 100, 100, 300, 450].map((x, i) => ({ x, y: x % 200, nacisk: i * 200 }))],
])("cudza kreska %s ma te same punkty co u autora, choć przychodzi w częściach", (_, punkty) => {
  const { ruch, widoczne } = odbiorca();
  const rysuje = wysylanieKreski((nowa) => ruch.dopisz(1, nowa));

  for (let ile = 1; ile <= punkty.length; ile++) {
    rysuje(kreska(...punkty.slice(0, ile)));
    vi.advanceTimersByTime(50);
  }

  expect(widoczne()).toEqual([kreska(...punkty)]);
});

it("po zgubionej części prowadzi prostą do następnej i odświeża też koniec, od którego ona odchodzi", () => {
  const { ruch, pokaz, widoczne } = odbiorca();

  ruch.dopisz(1, czesc(0, [0, 0, 300], [50, 0, 400], [50, 0, 500]));
  ruch.dopisz(1, czesc(100, [100, 0, 600]));
  ruch.dopisz(1, czesc(500, [100, 0, 700])); // część od 200 do 500 przepadła

  const punkty = punktyKreski(widoczne()[0]).map(({ x, nacisk }) => [x, nacisk]);
  expect(punkty).toEqual([[0, 300], [50, 400], [100, 500], [200, 600], [500, 600], [600, 700]]);
  expect(pokaz.mock.lastCall![1]).toEqual({ x0: 30, y0: -20, x1: 620, y1: 20 });
});

it("pokazuje najwyżej tyle punktów jednej karty, ile wynosi limit, w jednej kresce i we wszystkich razem", () => {
  const { ruch, pokaz, widoczne } = odbiorca();
  const przesuniecia = Array.from({ length: 999 }, (): [number, number] => [1, 0]);
  const dopisz = (karta: number, id: string) => ruch.dopisz(karta, { id, x: 0, y: 0, przesuniecia, ...STYL });
  const ilePunktow = () => widoczne().flatMap((widoczna: Kreska) => widoczna.przesuniecia).length;

  for (let i = 0; i < 50; i++) dopisz(1, "jedna");
  const wJednej = ilePunktow();
  expect(wJednej).toBeLessThanOrEqual(NAJWIECEJ_PUNKTOW_KARTY);
  expect(wJednej, "część, która się mieści, jest widoczna").toBeGreaterThan(NAJWIECEJ_PUNKTOW_KARTY - 2000);

  for (let i = 0; i < 50; i++) dopisz(1, `kolejna ${i}`);
  expect(ilePunktow()).toBeLessThanOrEqual(NAJWIECEJ_PUNKTOW_KARTY);

  pokaz.mockClear();
  dopisz(1, "jedna");
  expect(pokaz, "nadmiar nie odświeża ekranu").not.toHaveBeenCalled();
  dopisz(2, "innej karty");
  expect(widoczne()).toContainEqual(expect.objectContaining({ id: "innej karty" }));
});

it("pokazuje najwyżej tyle kresek jednej karty, ile wynosi limit, a po zniknięciu jednej jest miejsce na następną", () => {
  const { ruch, widoczne } = odbiorca();
  const dopisz = (id: string) => ruch.dopisz(1, { id, x: 0, y: 0, przesuniecia: [], ...STYL });

  for (let i = 0; i < 50; i++) dopisz(`${i}`);
  expect(widoczne()).toHaveLength(NAJWIECEJ_KRESEK_KARTY);

  ruch.usun(["0"]);
  dopisz("nastepna");
  expect(widoczne().at(-1).id).toBe("nastepna");
});

it("do cudzej kreski nie dopisuje punktów z innej karty", () => {
  const { ruch, widoczne } = odbiorca();
  const dopisz = (karta: number) => ruch.dopisz(karta, { id: "a", x: 0, y: 0, przesuniecia: [[10, 0]], ...STYL });

  dopisz(1);
  dopisz(2);

  expect(punktyKreski(widoczne()[0])).toHaveLength(2);
});

it("porzuconą kreskę usuwa tylko na wiadomość z karty, która ją rysuje", () => {
  const { ruch, widoczne } = odbiorca();
  ruch.dopisz(1, { id: "a", x: 0, y: 0, przesuniecia: [], ...STYL });

  ruch.porzuc(2, "a");
  ruch.porzuc(1, "nieznana");
  expect(widoczne()).toHaveLength(1);

  ruch.porzuc(1, "a");
  expect(widoczne()).toEqual([]);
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
