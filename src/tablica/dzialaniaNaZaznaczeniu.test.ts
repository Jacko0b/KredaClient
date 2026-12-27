/** Testy działań na zaznaczeniu: kolejność i miejsce kopii oraz to, co zostaje po odrzuconej liście. */
import { expect, it, vi } from "vitest";
import { utworzDzialaniaNaZaznaczeniu } from "./dzialaniaNaZaznaczeniu";
import { Elementy } from "./elementy";
import { WSZYSTKO, type Obrys } from "./geometria";
import type { Dzialanie } from "./historia";
import { kreskaZPunktow, type Kreska } from "./rodzaje/kreska";
import { ksztaltMiedzy } from "./rodzaje/ksztalt";
import { strzalkaMiedzy } from "./rodzaje/strzalka";
import { utworzZaznaczenie } from "./zaznaczenie";

const STYL = { kolor: "#000000", grubosc: 30, krycie: 100 };

/** Dwie kropki, „dol” pod „gora”, obie zaznaczone, i ekran 1000×1000 od początku tablicy. */
function przygotuj() {
  const elementy = new Elementy();
  elementy.przyjmij(["dol", "gora"].map((id, i) => ({
    operacja: "dodaj",
    element: { ...kreskaZPunktow(id, STYL, [{ x: 100 + 100 * i, y: 100 }]), kolejnosc: i + 1, wersja: 0 },
  })));
  const dlugoscNaTablicy = (piksele: number) => piksele / 0.7; // odstęp kopii 34,28…
  const zaznaczenie = utworzZaznaczenie(elementy, vi.fn(), dlugoscNaTablicy, {});
  elementy.poZmianie = () => zaznaczenie.nadaz();
  zaznaczenie.zaznacz(["dol", "gora"]);
  let ekran: Obrys = { x0: 0, y0: 0, x1: 1000, y1: 1000 };
  let miesciSie = true;
  const wykonaj = vi.fn(([zmiany]: Dzialanie) => {
    const lista = { id: crypto.randomUUID(), zmiany };
    elementy.wykonaj(lista);
    if (!miesciSie) elementy.wycofaj(lista);
  });
  const dzialania = utworzDzialaniaNaZaznaczeniu({
    elementy,
    zaznaczone: zaznaczenie.zaznaczone,
    zaznacz: zaznaczenie.zaznacz,
    widocznyObszar: () => ekran,
    dlugoscNaTablicy,
    wykonaj,
  });
  return {
    ...dzialania,
    elementy,
    wykonaj,
    zaznacz: zaznaczenie.zaznacz,
    zaznaczoneElementy: zaznaczenie.zaznaczone,
    zaznaczone: () => zaznaczenie.zaznaczone().map(({ id }) => id),
    odznacz: () => zaznaczenie.zaznacz([]),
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
  const { kopiuj, usunZaznaczone, wklej, zaznaczone, miejsca, przejdz } = przygotuj();
  kopiuj();
  usunZaznaczone();
  expect(zaznaczone()).toEqual([]);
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

it("po odrzuconym usunięciu elementy wracają zaznaczone", () => {
  const { usunZaznaczone, zaznaczone, miejsca, odrzucaj, wykonaj } = przygotuj();
  odrzucaj();

  usunZaznaczone();

  expect(wykonaj).toHaveBeenCalledTimes(1);
  expect(miejsca()).toEqual([[100, 100], [200, 100]]);
  expect(zaznaczone()).toEqual(["dol", "gora"]);
});

it("przenosi zaznaczone w kolejności, która zachowa ich ułożenie, i zostawia je zaznaczone", () => {
  const { naWierzch, podSpod, zaznaczone, wykonaj } = przygotuj();

  expect([naWierzch(), podSpod()]).toEqual([false, false]);

  expect(wykonaj.mock.calls).toEqual([
    [[[{ operacja: "naWierzch", id: "dol" }, { operacja: "naWierzch", id: "gora" }]]],
    [[[{ operacja: "podSpod", id: "gora" }, { operacja: "podSpod", id: "dol" }]]],
  ]);
  expect(zaznaczone()).toEqual(["dol", "gora"]);
});

it("bez zaznaczenia i z pustym schowkiem niczego nie wykonuje", () => {
  const { usunZaznaczone, kopiuj, wklej, powiel, naWierzch, podSpod, zaznaczWidoczne, odznacz, przejdz, zaznaczone, wykonaj } = przygotuj();
  odznacz();
  przejdz(5000);

  const dzialania = [usunZaznaczone, kopiuj, wklej, powiel, naWierzch, podSpod, zaznaczWidoczne];
  expect(dzialania.map((dzialanie) => dzialanie())).toEqual(dzialania.map(() => false));

  expect(zaznaczone()).toEqual([]);
  expect(wykonaj).not.toHaveBeenCalled();
});

it("kopia strzałki jest przypięta do kopii swojego celu, a bez niej nie jest przypięta", () => {
  const { elementy, zaznacz, powiel, zaznaczoneElementy } = przygotuj();
  const cel = ksztaltMiedzy("cel", "prostokat", STYL, { x: 500, y: 500 }, { x: 600, y: 600 });
  const strzalka = strzalkaMiedzy("strzałka", "koniec", STYL, { x: 100, y: 550 }, { x: 500, y: 550 }, {
    koniec: { element: "cel", x: 0, y: 0.5 },
  });
  elementy.wykonaj({ id: "lista", zmiany: [strzalka, cel].map((element) => ({ operacja: "dodaj", element })) });

  zaznacz(["strzałka", "cel"]);
  powiel();
  const [kopiaStrzalki, kopiaCelu] = zaznaczoneElementy();
  expect(kopiaStrzalki).toMatchObject({ x: 134, y: 584, przypiecia: { koniec: { element: kopiaCelu.id, x: 0, y: 0.5 } } });

  zaznacz(["strzałka"]);
  powiel();
  expect(zaznaczoneElementy()).toMatchObject([{ rodzaj: "strzalka", x: 134, dx: 400 }]);
  expect(zaznaczoneElementy()[0]).not.toHaveProperty("przypiecia");
});
