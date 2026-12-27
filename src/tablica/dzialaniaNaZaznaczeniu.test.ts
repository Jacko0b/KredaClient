/** Testy działań na zaznaczeniu: kolejność i miejsce kopii oraz to, co zostaje po odrzuconej liście. */
import { expect, it, vi } from "vitest";
import { utworzDzialaniaNaZaznaczeniu } from "./dzialaniaNaZaznaczeniu";
import { Elementy } from "./elementy";
import { WSZYSTKO, type Obrys } from "./geometria";
import type { Dzialanie } from "./historia";
import { kreskaZPunktow, type Kreska } from "./rodzaje/kreska";

const STYL = { kolor: "#000000", grubosc: 30, krycie: 100 };

/** Dwie kropki, „dol” pod „gora”, obie zaznaczone, i ekran 1000×1000 od początku tablicy. */
function przygotuj() {
  const elementy = new Elementy();
  elementy.przyjmij(["dol", "gora"].map((id, i) => ({
    operacja: "dodaj",
    element: { ...kreskaZPunktow(id, STYL, [{ x: 100 + 100 * i, y: 100 }]), kolejnosc: i + 1 },
  })));
  let zaznaczone = ["dol", "gora"];
  let ekran: Obrys = { x0: 0, y0: 0, x1: 1000, y1: 1000 };
  let miesciSie = true;
  const wykonaj = vi.fn(([zmiany]: Dzialanie) => {
    if (miesciSie) elementy.wykonaj({ id: crypto.randomUUID(), zmiany });
  });
  const dzialania = utworzDzialaniaNaZaznaczeniu({
    elementy,
    zaznaczone: () => zaznaczone.map((id) => elementy.znajdz(id)!.element),
    zaznacz: (identyfikatory) => (zaznaczone = identyfikatory),
    widocznyObszar: () => ekran,
    dlugoscNaTablicy: (piksele) => piksele / 0.7, // odstęp 34,28…
    wykonaj,
  });
  return {
    ...dzialania,
    wykonaj,
    zaznaczone: () => zaznaczone,
    odznacz: () => (zaznaczone = []),
    miejsca: () => elementy.wObszarze(WSZYSTKO).map(({ x, y }) => [x, y]),
    przejdz: (x: number) => (ekran = { x0: x, y0: x, x1: x + 1000, y1: x + 1000 }),
    odrzucaj: () => (miesciSie = false),
  };
}

it("powiela nad resztą w tej samej kolejności, z nowymi identyfikatorami, i zaznacza kopie", () => {
  const { powiel, zaznaczone, miejsca, wykonaj } = przygotuj();

  expect(powiel()).toBe(true);

  expect(miejsca()).toEqual([[100, 100], [200, 100], [134, 134], [234, 134]]);
  expect(new Set([...zaznaczone(), "dol", "gora"]).size).toBe(4);
  expect(wykonaj).toHaveBeenCalledTimes(1);
});

it("wkleja obok ostatniego wklejenia, także po usunięciu wzorów, a poza ekranem na jego środek", () => {
  const { kopiuj, usunZaznaczone, wklej, odznacz, miejsca, przejdz } = przygotuj();
  kopiuj();
  usunZaznaczone();
  odznacz();
  kopiuj(); // bez zaznaczenia schowek zostaje

  wklej();
  wklej();
  expect(miejsca()).toEqual([[134, 134], [234, 134], [168, 168], [268, 168]]);

  przejdz(5000);
  wklej();
  wklej();
  expect(miejsca().slice(4)).toEqual([[5450, 5500], [5550, 5500], [5484, 5534], [5584, 5534]]);
});

it("po odrzuconej liście zostawia zaznaczone wzory, a następne wklejenie ląduje w tym samym miejscu", () => {
  const { kopiuj, wklej, powiel, zaznaczone, odrzucaj, wykonaj } = przygotuj();
  kopiuj();
  odrzucaj();

  expect([powiel(), wklej(), wklej()]).toEqual([false, false, false]);

  expect(zaznaczone()).toEqual(["dol", "gora"]);
  const [drugie, trzecie] = wykonaj.mock.calls.slice(1).map(([[zmiany]]) => zmiany.map((zmiana) => (zmiana as { element: Kreska }).element.x));
  expect(trzecie).toEqual(drugie);
});

it("bez zaznaczenia i z pustym schowkiem niczego nie wykonuje", () => {
  const { usunZaznaczone, kopiuj, wklej, powiel, zaznaczWidoczne, odznacz, przejdz, zaznaczone, wykonaj } = przygotuj();
  odznacz();
  przejdz(5000);

  expect([usunZaznaczone(), kopiuj(), wklej(), powiel(), zaznaczWidoczne()]).toEqual([false, false, false, false, false]);

  expect(zaznaczone()).toEqual([]);
  expect(wykonaj).not.toHaveBeenCalled();
});
