/** Testy pamięci obrazów: kiedy pobiera, w jakiej wielkości dekoduje, co zapomina i kiedy próbuje jeszcze raz. */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { utworzBitmapy, type PobierzObraz } from "./bitmapy";
import { Elementy } from "./elementy";
import type { Obraz } from "./rodzaje/obraz";
import { LIMIT_PIKSELI } from "./wielkoscBitmap";

/** Plik 1600×1200. */
const dekoduj = vi.fn(async (_zrodlo: unknown, opcje?: ImageBitmapOptions) => ({
  width: opcje?.resizeWidth ?? 1600, height: opcje?.resizeHeight ?? 1200, close: vi.fn(),
}));
beforeEach(() => vi.stubGlobal("createImageBitmap", dekoduj));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const obraz = (id: string, x = 0, szerokosc = 3200): Obraz =>
  ({ id, rodzaj: "obraz", skrot: "s", x, y: 0, szerokosc, wysokosc: (szerokosc * 3) / 4 });

/** Ekran 1000×1000 jednostek w 100%, z obrazami na tablicy. */
function przygotuj(...obrazy: Obraz[]) {
  const elementy = new Elementy();
  elementy.przyjmij(obrazy.map((element, i) => ({ operacja: "dodaj", element: { ...element, kolejnosc: i + 1, wersja: 0 } })));
  const widok = { x: 0, skala: 0.1 };
  const pobierz = vi.fn<PobierzObraz>(async () => new Blob());
  const odswiez = vi.fn();
  const bitmapy = utworzBitmapy({
    elementy, pobierz, odswiez,
    widocznyObszar: () => ({ x0: widok.x, y0: 0, x1: widok.x + 10_000, y1: 10_000 }),
    skala: () => widok.skala,
  });
  const idz = (x: number) => {
    widok.x = x;
    bitmapy.nadaz();
  };
  const przybliz = (skala: number) => {
    widok.skala = skala;
    bitmapy.nadaz();
  };
  const gotowa = (element: Obraz, szerokosc: number) =>
    vi.waitFor(() => expect(bitmapy.znajdz(element)?.width).toBe(szerokosc));
  return { ...bitmapy, elementy, pobierz, odswiez, idz, przybliz, gotowa };
}

it("pobiera raz dla wszystkich elementów z tym plikiem i odświeża każdy, gdy jest co pokazać", async () => {
  const [a, b] = [obraz("a"), obraz("b", 5000)];
  const { znajdz, pobierz, odswiez, gotowa } = przygotuj(a, b);
  expect(pobierz).not.toHaveBeenCalled();
  expect([znajdz(a), znajdz(b)]).toEqual([undefined, undefined]);

  await gotowa(a, 400); // na ekranie ma 320 px
  expect(pobierz).toHaveBeenCalledOnce();
  expect(odswiez.mock.calls.map(([{ x0 }]) => x0)).toEqual([0, 5000]);
});

it("po zmianie przybliżenia dekoduje na nowo tylko wtedy, gdy bitmapa jest za mała albo dużo za duża", async () => {
  const a = obraz("a");
  const { gotowa, przybliz, znajdz } = przygotuj(a);
  await gotowa(a, 400);
  const pierwsza = znajdz(a)!;
  dekoduj.mockClear();

  przybliz(0.12);
  expect(dekoduj).not.toHaveBeenCalled();
  przybliz(0.4);
  expect(znajdz(a), "do końca dekodowania widać poprzednią").toBe(pierwsza);
  await gotowa(a, 1600);
  expect(pierwsza.close).toHaveBeenCalledOnce();
  przybliz(0.1);
  await gotowa(a, 400);
});

it("wielkość wybiera największy element z tym plikiem", async () => {
  const [mala, duza] = [obraz("a"), obraz("b", 4000, 8000)];
  const { znajdz, gotowa } = przygotuj(mala, duza);
  znajdz(mala);
  znajdz(duza);
  await gotowa(mala, 800);
});

it("zapomina obraz dalej niż o rząd kawałków, przerywa jego pobieranie i po powrocie pobiera od nowa", async () => {
  const a = obraz("a");
  const { znajdz, pobierz, gotowa, idz } = przygotuj(a);
  await gotowa(a, 400);
  const bitmapa = znajdz(a)!;

  idz(20_000); // ekran zaczyna się w kawałku 1, więc 0 jest jeszcze w zapasie
  expect(znajdz(a)).toBe(bitmapa);
  idz(20_500);
  expect(bitmapa.close).toHaveBeenCalledOnce();
  idz(0);
  expect(znajdz(a)).toBeUndefined();
  expect(pobierz).toHaveBeenCalledTimes(2);

  idz(50_000);
  expect(pobierz.mock.calls[1][1].aborted).toBe(true);
});

it("usunięty element zostaje w pamięci, więc cofnięcie widać od razu", async () => {
  const a = obraz("a");
  const { znajdz, elementy, nadaz, gotowa } = przygotuj(a);
  await gotowa(a, 400);
  elementy.przyjmij([{ operacja: "usun", id: "a" }]);
  nadaz();
  expect(znajdz(a)).toBeDefined();
});

it("nieudane pobieranie powtarza po powrocie obrazu na ekran albo połączenia, a nie przy każdym rysowaniu", async () => {
  const a = obraz("a");
  const { znajdz, pobierz, idz, ponow, odswiez, gotowa } = przygotuj(a);
  pobierz.mockRejectedValue(new TypeError("Failed to fetch"));
  znajdz(a);
  await pobierz.mock.results[0].value.catch(() => {});
  await Promise.resolve();
  idz(1000);
  znajdz(a);
  expect(pobierz).toHaveBeenCalledOnce();

  idz(5000); // cały za brzegiem ekranu, choć jeszcze w zapasie
  idz(0);
  znajdz(a);
  expect(pobierz).toHaveBeenCalledTimes(2);
  await pobierz.mock.results[1].value.catch(() => {});
  await Promise.resolve();

  pobierz.mockResolvedValue(new Blob());
  ponow();
  expect(odswiez).toHaveBeenCalledOnce();
  await gotowa(a, 400);
  expect(pobierz).toHaveBeenCalledTimes(3);
});

it("podanego pliku nie pobiera", async () => {
  const a = obraz("a");
  const { podaj, pobierz, gotowa } = przygotuj(a);
  podaj(a, new Blob());
  await gotowa(a, 400);
  expect(pobierz).not.toHaveBeenCalled();
});

it("bitmapy wielu dużych plików nigdy nie przekraczają razem limitu, a zwykły obraz obok nich jest ostry", async () => {
  const otwarte = new Set<unknown>();
  // Plik ma wymiary zapisane w treści.
  vi.stubGlobal("createImageBitmap", async (zrodlo: unknown, opcje?: ImageBitmapOptions) => {
    const [width, height] = zrodlo instanceof Blob
      ? (await zrodlo.text()).split("x").map(Number)
      : [opcje!.resizeWidth!, opcje!.resizeHeight!];
    const bitmapa = { width, height, close: () => otwarte.delete(bitmapa) };
    otwarte.add(bitmapa);
    return bitmapa;
  });
  const zwykly = { ...obraz("zwykly"), skrot: "1600x1200" };
  const wielki = (i: number, szerokosc: number): Obraz =>
    ({ ...obraz(`${szerokosc}-${i}`, 0, szerokosc), skrot: `${8000 - i}x${szerokosc === 1 ? 6249 : 6250}`, wysokosc: 1_000_000 });
  const szerokie = Array.from({ length: 12 }, (_, i) => wielki(i, 1_000_000));
  const waskie = Array.from({ length: 12 }, (_, i) => wielki(i, 1));
  const { znajdz, pobierz, odswiez, idz } = przygotuj(...szerokie, zwykly, ...waskie);
  pobierz.mockImplementation(async (skrot) => new Blob([skrot]));

  let naEkranie = [...szerokie, zwykly, ...waskie];
  const trzymane = () => naEkranie.flatMap((element) => znajdz(element) ?? []);
  const sumy: number[] = [];
  odswiez.mockImplementation(() => sumy.push(trzymane().reduce((razem, { width, height }) => razem + width * height, 0)));
  trzymane();
  await vi.waitFor(() => expect(trzymane()).toHaveLength(25));
  await vi.waitFor(() => expect(otwarte).toEqual(new Set(trzymane())));
  expect(znajdz(zwykly)!.width, "na ekranie ma 320 px").toBe(400);
  const przedtem = znajdz(szerokie[0])!.width;

  naEkranie = szerokie; // wąskie i zwykły zostają z lewej, więc szerokie dostają ich miejsce
  idz(100_000);
  await vi.waitFor(() => expect(szerokie.every((element) => znajdz(element)!.width > przedtem)).toBe(true));
  await vi.waitFor(() => expect(otwarte).toEqual(new Set(trzymane())));
  expect(Math.max(...sumy)).toBeLessThanOrEqual(LIMIT_PIKSELI);
});
