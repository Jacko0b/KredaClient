/** Testy pamięci elementów: moje niepotwierdzone zmiany nad stanem serwera, kolejność i to, co trzeba narysować od nowa. */
import { beforeEach, expect, it, vi } from "vitest";
import { Elementy, type ElementZSerwera, type Lista, type MojaZmiana, type Zmiana } from "./elementy";
import { kreska, kreskaZPunktow } from "./rodzaje/kreska";

const WSZEDZIE = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 };
const kropka = (id: string, x = 0) =>
  kreskaZPunktow(id, { kolor: "#000000", grubosc: 20, krycie: 100 }, [{ x, y: 0 }]);
const zSerwera = (id: string, kolejnosc: number, x = 0): ElementZSerwera => ({ ...kropka(id, x), kolejnosc });
const dodaj = (element: ElementZSerwera): Zmiana<ElementZSerwera> => ({ operacja: "dodaj", element });
const lista = (...zmiany: MojaZmiana[]): Lista => ({ id: crypto.randomUUID(), zmiany });

let elementy: Elementy;
const rysuj = vi.fn();
beforeEach(() => {
  elementy = new Elementy();
  elementy.poZmianie = rysuj;
  rysuj.mockClear();
});
const widoczne = () => elementy.wObszarze(WSZEDZIE).map(({ id }) => id);

it("o tym, co leży wyżej, decyduje kolejność z serwera, a moje nowe elementy są nad wszystkim", () => {
  elementy.wykonaj(lista({ operacja: "dodaj", element: kropka("moja") }));
  elementy.wykonaj(lista({ operacja: "dodaj", element: kropka("druga moja") }));
  elementy.przyjmij([dodaj(zSerwera("b", 2)), dodaj(zSerwera("a", 1))]);

  expect(widoczne()).toEqual(["a", "b", "moja", "druga moja"]);
});

it("moja zmiana nie rusza kolejności elementu", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2))]);

  elementy.wykonaj(lista({ operacja: "zmien", element: kropka("a", 50) }));

  expect(widoczne()).toEqual(["a", "b"]);
});

it("podaje tylko elementy, które zachodzą na obszar", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2, 500))]);

  expect(elementy.wObszarze({ x0: 5, y0: 0, x1: 100, y1: 10 })).toMatchObject([{ id: "a" }]);
});

it("potwierdzona zmiana wygląda tak samo, więc niczego nie rysuje od nowa", () => {
  const moja = lista({ operacja: "dodaj", element: kropka("a") });
  elementy.wykonaj(moja);
  rysuj.mockClear();

  elementy.zatwierdz(moja, { a: 5 });
  expect(rysuj).not.toHaveBeenCalled();

  elementy.przyjmij([dodaj(zSerwera("nad", 6)), dodaj(zSerwera("pod", 4))]);
  expect(widoczne()).toEqual(["pod", "a", "nad"]);
});

it("moja kreska, która po potwierdzeniu trafia pod cudzą, rysuje się od nowa", () => {
  const moja = lista({ operacja: "dodaj", element: kropka("moja") });
  elementy.wykonaj(moja);
  elementy.przyjmij([dodaj(zSerwera("cudza", 6))]);
  expect(widoczne()).toEqual(["cudza", "moja"]);

  elementy.zatwierdz(moja, { moja: 5 });

  expect(widoczne()).toEqual(["moja", "cudza"]);
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmieniony: { x0: -10, y0: -10, x1: 10, y1: 10 } });
});

it("po odrzuceniu mojej zmiany wraca to, co ma serwer, także gdy zmieniło się w międzyczasie", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2))]);
  const moja = lista({ operacja: "usun", id: "a" }, { operacja: "usun", id: "b" });
  elementy.wykonaj(moja);
  expect(widoczne()).toEqual([]);

  elementy.przyjmij([{ operacja: "usun", id: "a" }]);
  elementy.wycofaj(moja);

  expect(widoczne()).toEqual(["b"]);
});

it("odrzucenie wcześniejszej listy nie cofa późniejszej zmiany tego samego elementu", () => {
  const dodanie = lista({ operacja: "dodaj", element: kropka("a") });
  elementy.wykonaj(dodanie);
  elementy.wykonaj(lista({ operacja: "usun", id: "a" }));

  elementy.wycofaj(dodanie);

  expect(widoczne()).toEqual([]);
});

it("zapomina wybrane elementy z serwera, ale nie moje niepotwierdzone", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2, 500))]);
  elementy.wykonaj(lista({ operacja: "dodaj", element: kropka("moja") }));

  elementy.zapomnij(({ obrys }) => obrys.x0 < 100);

  expect(widoczne()).toEqual(["b", "moja"]);
});

it("po przesunięciu elementu zmieniony obszar obejmuje stare i nowe miejsce", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1))]);

  elementy.wykonaj(lista({ operacja: "zmien", element: kreska.przesun(kropka("a"), 100, 0) }));

  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmieniony: { x0: -10, y0: -10, x1: 110, y1: 10 } });
});

it("element nad wszystkimi wystarczy dorysować, a włożony pod inne trzeba odświeżyć", () => {
  const obrys = { x0: -10, y0: -10, x1: 10, y1: 10 };
  const [najwyzszy, nizszy, podMoim] = [zSerwera("a", 5), zSerwera("b", 3), zSerwera("c", 9)];
  const moj = kropka("moja");

  elementy.przyjmij([dodaj(najwyzszy)]);
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set([najwyzszy]), zmieniony: null });
  elementy.przyjmij([dodaj(nizszy)]);
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmieniony: obrys });
  elementy.wykonaj(lista({ operacja: "dodaj", element: moj }));
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set([moj]), zmieniony: null });
  elementy.przyjmij([dodaj(podMoim)]);
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmieniony: obrys });
});

it("element, który przychodzi drugi raz, odświeża swoje miejsce, zamiast rysować się na sobie", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1))]);

  elementy.przyjmij([dodaj(zSerwera("a", 1))]);

  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmieniony: { x0: -10, y0: -10, x1: 10, y1: 10 } });
});

it("usunięcie nieznanego elementu niczego nie zmienia", () => {
  elementy.przyjmij([{ operacja: "usun", id: "a" }]);

  expect(rysuj).not.toHaveBeenCalled();
});

it("przywrócony element od razu leży na dawnym miejscu, także gdy serwer podał je dopiero po usunięciu", () => {
  const dodanie = lista({ operacja: "dodaj", element: kropka("a") });
  elementy.wykonaj(dodanie);
  elementy.wykonaj(lista({ operacja: "usun", id: "a" }));
  elementy.wykonaj(lista({ operacja: "dodaj", id: "a" }));
  elementy.przyjmij([dodaj(zSerwera("nad", 6))]);
  elementy.zatwierdz(dodanie, { a: 5 });

  expect(widoczne()).toEqual(["a", "nad"]);
});

it("element przywrócony pod inny odświeża swoje miejsce, zamiast rysować się na wierzchu", () => {
  elementy.wykonaj(lista({ operacja: "dodaj", element: kropka("dol") }));
  elementy.wykonaj(lista({ operacja: "dodaj", element: kropka("gora") }));
  elementy.wykonaj(lista({ operacja: "usun", id: "dol" }));

  elementy.wykonaj(lista({ operacja: "dodaj", id: "dol" }));

  expect(widoczne()).toEqual(["dol", "gora"]);
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmieniony: { x0: -10, y0: -10, x1: 10, y1: 10 } });
});

it("przywrócenie, którego serwer nie wykonał, znika, a pozostałe z tej samej listy zostają", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2))]);
  const usuniecie = lista({ operacja: "usun", id: "a" }, { operacja: "usun", id: "b" });
  elementy.wykonaj(usuniecie);
  elementy.zatwierdz(usuniecie, {});
  const powrot = lista({ operacja: "dodaj", id: "b" }, { operacja: "dodaj", id: "a" });
  elementy.wykonaj(powrot);
  expect(widoczne()).toEqual(["a", "b"]);

  elementy.zatwierdz(powrot, { b: 2 });

  expect(widoczne()).toEqual(["b"]);
});
