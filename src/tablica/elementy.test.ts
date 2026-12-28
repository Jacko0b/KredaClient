/** Testy pamięci elementów: moje niepotwierdzone zmiany nad stanem serwera, kolejność i to, co trzeba narysować od nowa. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Elementy, type ElementZSerwera, type Lista, type MojaZmiana, type Zmiana } from "./elementy";
import { WSZYSTKO } from "./geometria";
import { zInnymiCelami } from "./przypiecia";
import { kreska, kreskaZPunktow, type Kreska } from "./rodzaje/kreska";
import { ksztaltMiedzy } from "./rodzaje/ksztalt";
import { strzalkaMiedzy } from "./rodzaje/strzalka";

const BOK = 10240; // kawałka
const kropka = (id: string, x = 0) =>
  kreskaZPunktow(id, { kolor: "#000000", grubosc: 20, krycie: 100 }, [{ x, y: 0 }]);
const OBRYS_KROPKI = { x0: -10, y0: -10, x1: 10, y1: 10 }; // w punkcie 0,0
const zSerwera = (id: string, kolejnosc: number, x = 0): Kreska & ElementZSerwera => ({ ...kropka(id, x), kolejnosc, wersja: 0 });
const dodaj = (element: ElementZSerwera): Zmiana<ElementZSerwera> => ({ operacja: "dodaj", element });
const lista = (...zmiany: MojaZmiana[]): Lista => ({ id: crypto.randomUUID(), zmiany });

let elementy: Elementy;
const rysuj = vi.fn();
beforeEach(() => {
  elementy = new Elementy();
  elementy.poZmianie = rysuj;
  rysuj.mockClear();
});
const widoczne = () => elementy.wObszarze(WSZYSTKO).map(({ id }) => id);

it("o tym, co leży wyżej, decyduje kolejność z serwera, a moje nowe elementy są nad wszystkim", () => {
  elementy.wykonaj(lista({ operacja: "dodaj", element: kropka("moja") }));
  elementy.wykonaj(lista({ operacja: "dodaj", element: kropka("druga moja") }));
  elementy.przyjmij([dodaj(zSerwera("b", 2)), dodaj(zSerwera("a", 1))]);

  expect(widoczne()).toEqual(["a", "b", "moja", "druga moja"]);
});

it("moje nowe elementy z różnych kawałków leżą w kolejności, w jakiej powstały", () => {
  elementy.wykonaj(lista({ operacja: "dodaj", element: kropka("sąsiedni kawałek", BOK + 20) }));
  elementy.wykonaj(lista({ operacja: "dodaj", element: kropka("na granicy", BOK) }));

  expect(widoczne()).toEqual(["sąsiedni kawałek", "na granicy"]);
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

  elementy.zatwierdz(moja, { a: 5 }, 1);
  expect(rysuj).not.toHaveBeenCalled();

  elementy.przyjmij([dodaj(zSerwera("nad", 6)), dodaj(zSerwera("pod", 4))]);
  expect(widoczne()).toEqual(["pod", "a", "nad"]);
});

it("moja kreska, która po potwierdzeniu trafia pod cudzą, rysuje się od nowa", () => {
  const moja = lista({ operacja: "dodaj", element: kropka("moja") });
  elementy.wykonaj(moja);
  elementy.przyjmij([dodaj(zSerwera("cudza", 6))]);
  expect(widoczne()).toEqual(["cudza", "moja"]);

  elementy.zatwierdz(moja, { moja: 5 }, 1);

  expect(widoczne()).toEqual(["moja", "cudza"]);
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmienione: [OBRYS_KROPKI] });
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

  elementy.zapomnij(elementy.zSerwera(OBRYS_KROPKI));

  expect(widoczne()).toEqual(["b", "moja"]);
});

it("nie zapomina elementu, którego stan zastąpił już nowszy", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1))]);
  const dawne = elementy.zSerwera(WSZYSTKO);
  elementy.przyjmij([dodaj(zSerwera("a", 1, 500))]);

  elementy.zapomnij(dawne);

  expect(widoczne()).toEqual(["a"]);
});

it("poza podanymi kawałkami leży to, co nie zachodzi na żaden z nich, także po przesunięciu i potwierdzeniu", () => {
  const przezGranice = zSerwera("przez granicę", 1, BOK);
  const ogromny = { ...zSerwera("ogromny", 2), przesuniecia: [[100 * BOK, 0]] as [number, number][] };
  elementy.przyjmij([dodaj(przezGranice), dodaj(ogromny), dodaj(zSerwera("przesuwany", 3)), dodaj(zSerwera("obok", 4, 3 * BOK))]);
  const przesuniecie = lista({ operacja: "zmien", element: kropka("przesuwany", 5 * BOK) });
  elementy.wykonaj(przesuniecie);
  const poza = (x: number) => elementy.zSerweraPoza([{ x, y: 0 }, { x, y: -1 }]).map(({ element }) => element.id).sort();

  expect(poza(0), "serwer ma jeszcze stare miejsce").toEqual(["obok"]);
  elementy.zatwierdz(przesuniecie, { przesuwany: 3 }, 1);
  expect(poza(0)).toEqual(["obok", "przesuwany"]);
  expect(poza(200)).toHaveLength(4);
});

it("po przesunięciu elementu zmieniony obszar obejmuje stare i nowe miejsce", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1))]);

  elementy.wykonaj(lista({ operacja: "zmien", element: kreska.przesun(kropka("a"), 100, 0) }));

  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmienione: [OBRYS_KROPKI, { x0: 90, y0: -10, x1: 110, y1: 10 }] });
});

it("moje niepotwierdzone przesunięcie zachowuje wygląd, który ktoś zmienił w międzyczasie, także po potwierdzeniu", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1))]);
  const przesuniecie = lista({ operacja: "przesun", id: "a", x: 100, y: 0 });
  elementy.wykonaj(przesuniecie);

  elementy.przyjmij([{ operacja: "zmien", element: { ...zSerwera("a", 1, 500), kolor: "#ff0000" } }]);
  expect(elementy.znajdz("a")!.element).toMatchObject({ x: 100, kolor: "#ff0000" });
  elementy.zatwierdz(przesuniecie, { a: 1 }, 1);

  expect(elementy.znajdz("a")!.element).toMatchObject({ x: 100, kolor: "#ff0000" });
});

it("element nad wszystkimi wystarczy dorysować, a włożony pod inne trzeba odświeżyć", () => {
  const [najwyzszy, nizszy, podMoim] = [zSerwera("a", 5), zSerwera("b", 3), zSerwera("c", 9)];
  const moj = kropka("moja");

  elementy.przyjmij([dodaj(najwyzszy)]);
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set([najwyzszy]), zmienione: [] });
  elementy.przyjmij([dodaj(nizszy)]);
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmienione: [OBRYS_KROPKI] });
  elementy.wykonaj(lista({ operacja: "dodaj", element: moj }));
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set([moj]), zmienione: [] });
  elementy.przyjmij([dodaj(podMoim)]);
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmienione: [OBRYS_KROPKI] });
});

it("element, który przychodzi drugi raz, odświeża swoje miejsce, zamiast rysować się na sobie", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1))]);

  elementy.przyjmij([dodaj(zSerwera("a", 1))]);

  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmienione: [OBRYS_KROPKI, OBRYS_KROPKI] });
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
  elementy.zatwierdz(dodanie, { a: 5 }, 1);

  expect(widoczne()).toEqual(["a", "nad"]);
});

it("element przywrócony pod inny odświeża swoje miejsce, zamiast rysować się na wierzchu", () => {
  elementy.wykonaj(lista({ operacja: "dodaj", element: kropka("dol") }));
  elementy.wykonaj(lista({ operacja: "dodaj", element: kropka("gora") }));
  elementy.wykonaj(lista({ operacja: "usun", id: "dol" }));

  elementy.wykonaj(lista({ operacja: "dodaj", id: "dol" }));

  expect(widoczne()).toEqual(["dol", "gora"]);
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmienione: [OBRYS_KROPKI] });
});

it("przywrócenie, którego serwer nie wykonał, znika, a pozostałe z tej samej listy zostają", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2))]);
  const usuniecie = lista({ operacja: "usun", id: "a" }, { operacja: "usun", id: "b" });
  elementy.wykonaj(usuniecie);
  elementy.zatwierdz(usuniecie, {}, 1);
  const powrot = lista({ operacja: "dodaj", id: "b" }, { operacja: "dodaj", id: "a" });
  elementy.wykonaj(powrot);
  expect(widoczne()).toEqual(["a", "b"]);

  elementy.zatwierdz(powrot, { b: 2 }, 1);

  expect(widoczne()).toEqual(["b"]);
});

const naWierzch = (id: string): MojaZmiana => ({ operacja: "naWierzch", id });
const podSpod = (id: string): MojaZmiana => ({ operacja: "podSpod", id });
const cofniecie = ({ id: idListy }: Lista, id: string): MojaZmiana => ({ operacja: "cofnijKolejnosc", id, lista: idListy });
const wykonana = (...zmiany: MojaZmiana[]) => {
  const moja = lista(...zmiany);
  elementy.wykonaj(moja);
  return moja;
};

it("przeniesiony element od razu leży nad albo pod wszystkim i odświeża swoje miejsce, a potwierdzenie nic nie rysuje", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2)), dodaj(zSerwera("c", 3))]);

  const wierzch = wykonana(naWierzch("a"));
  expect(widoczne()).toEqual(["b", "c", "a"]);
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmienione: [OBRYS_KROPKI] });
  const spod = wykonana(podSpod("c"));
  expect(widoczne()).toEqual(["c", "b", "a"]);
  expect(rysuj).toHaveBeenLastCalledWith({ nowe: new Set(), zmienione: [OBRYS_KROPKI] });
  rysuj.mockClear();
  elementy.zatwierdz(wierzch, { a: 4 }, 1);
  elementy.zatwierdz(spod, { c: -1 }, 1);

  expect(widoczne()).toEqual(["c", "b", "a"]);
  expect(rysuj).not.toHaveBeenCalled();
});

it("przeniesienie elementu, który niczego nie mija albo na nic nie zachodzi, nic nie rysuje", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2)), dodaj(zSerwera("obok", 3, 500))]);
  rysuj.mockClear();

  wykonana(naWierzch("b"));
  wykonana(podSpod("obok"));

  expect(widoczne()).toEqual(["obok", "a", "b"]);
  expect(rysuj).not.toHaveBeenCalled();
});

it("bez połączenia cofa i ponawia też kolejność elementu, którego miejsca serwer jeszcze nie podał", () => {
  const dodanie = wykonana({ operacja: "dodaj", element: kropka("a") }, { operacja: "dodaj", element: kropka("b") });
  const wierzch = wykonana(naWierzch("a"));
  const cofniete = wykonana(cofniecie(wierzch, "a"));
  expect(widoczne()).toEqual(["a", "b"]);
  const ponowione = wykonana(cofniecie(cofniete, "a"));
  expect(widoczne()).toEqual(["b", "a"]);

  elementy.zatwierdz(dodanie, { a: 1, b: 2 }, 1);
  elementy.zatwierdz(wierzch, { a: 3 }, 1);
  expect(widoczne()).toEqual(["b", "a"]);
  elementy.wycofaj(ponowione);
  expect(widoczne()).toEqual(["a", "b"]);
  elementy.zatwierdz(cofniete, { a: 1 }, 1);

  wykonana(cofniecie(cofniete, "a"));
  expect(elementy.znajdz("a")!.kolejnosc, "miejsce podane przez serwer").toBe(3);
});

it("przesunięcie po zmianie kolejności dostaje miejsce, które serwer podał dla tej zmiany", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2))]);
  const wierzch = wykonana(naWierzch("a"));
  wykonana({ operacja: "przesun", id: "a", x: 5, y: 0 });

  elementy.zatwierdz(wierzch, { a: 3 }, 1);

  expect(elementy.znajdz("a")).toMatchObject({ kolejnosc: 3, element: { x: 5 } });
});

it("cudza zmiana kolejności odświeża miejsce elementu, a moja niepotwierdzona zostaje nad nią", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2))]);
  rysuj.mockClear();
  elementy.przyjmij([{ operacja: "zmien", element: zSerwera("a", 3) }]);
  expect(widoczne()).toEqual(["b", "a"]);
  expect(rysuj).toHaveBeenCalledOnce();

  wykonana(naWierzch("b"));
  elementy.przyjmij([{ operacja: "zmien", element: { ...zSerwera("b", -1), kolor: "#ff0000" } }]);

  expect(widoczne()).toEqual(["a", "b"]);
  expect(elementy.znajdz("b")!.element).toMatchObject({ kolor: "#ff0000" });
});

it("element usunięty przez kogoś przed zapisem mojego przeniesienia znika od razu i nie wraca, a reszta się przenosi", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2)), dodaj(zSerwera("c", 3))]);
  const wierzch = wykonana(naWierzch("a"), naWierzch("b"));

  elementy.przyjmij([{ operacja: "usun", id: "b" }]);
  expect(widoczne()).toEqual(["c", "a"]);
  elementy.zatwierdz(wierzch, { a: 4 }, 1);
  expect(widoczne()).toEqual(["c", "a"]);
  wykonana(cofniecie(wierzch, "b"), cofniecie(wierzch, "a"));

  expect(widoczne()).toEqual(["a", "c"]);
});

it("po odrzuconym przeniesieniu wraca dawna kolejność", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2))]);

  elementy.wycofaj(wykonana(naWierzch("a")));

  expect(widoczne()).toEqual(["a", "b"]);
});

it("cofnięcie, którego serwer już nie pamięta, wraca do tego, co ma serwer", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2))]);
  const wierzch = wykonana(naWierzch("a"));
  elementy.zatwierdz(wierzch, { a: 3 }, 1);
  const cofniete = wykonana(cofniecie(wierzch, "a"));
  expect(widoczne()).toEqual(["a", "b"]);

  elementy.zatwierdz(cofniete, {}, 1);

  expect(widoczne()).toEqual(["b", "a"]);
});

it.each<[string, MojaZmiana]>([
  ["przesunięcie", { operacja: "przesun", id: "a", x: 500, y: 0 }],
  ["zmiana wyglądu", { operacja: "zmien", element: kropka("a", 500) }],
  ["przeniesienie na wierzch", naWierzch("a")],
])("%s wycofane po niepotwierdzonym przywróceniu nie zostawia śladu", (_, zmiana) => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2))]);
  elementy.zatwierdz(wykonana({ operacja: "usun", id: "a" }), {}, 1);
  const przywrocenie = wykonana({ operacja: "dodaj", id: "a" });

  elementy.wycofaj(wykonana(zmiana));
  expect(elementy.znajdz("a")).toMatchObject({ kolejnosc: 1, element: { x: 0 } });
  elementy.zatwierdz(przywrocenie, { a: 1 }, 1);

  const naSerwerze = elementy.zSerwera(WSZYSTKO).find(({ element }) => element.id === "a");
  expect(naSerwerze).toMatchObject({ kolejnosc: 1, element: { x: 0 } });
});

it("zmiana elementu zapomnianego po odejściu daleko zaczyna się od jego ostatniego stanu z serwera", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1)), dodaj(zSerwera("b", 2))]);
  const wierzch = wykonana(naWierzch("a"));
  elementy.zatwierdz(wierzch, { a: 3 }, 1);
  elementy.zapomnij(elementy.zSerwera(WSZYSTKO));

  elementy.wycofaj(wykonana({ operacja: "przesun", id: "a", x: 500, y: 0 }));
  wykonana(cofniecie(wierzch, "a"));

  expect(elementy.znajdz("a")).toMatchObject({ kolejnosc: 1, element: { x: 0 } });
});

it("zapomnienie stanu z serwera nie zmienia tego, co widać po mojej niepotwierdzonej zmianie", () => {
  elementy.przyjmij([dodaj(zSerwera("a", 1))]);
  wykonana({ operacja: "zmien", element: kropka("a", 500) });

  elementy.zapomnij(elementy.zSerwera(WSZYSTKO));

  expect(elementy.znajdz("a")).toMatchObject({ kolejnosc: 1, element: { x: 500 } });
});

it("element z listy potwierdzonej bez kolejności można przywrócić, choć nie przyszedł w żadnym kawałku", () => {
  elementy.zatwierdzBezKolejnosci(wykonana({ operacja: "dodaj", element: kropka("a", 70) }));
  expect(widoczne()).toEqual([]);

  wykonana({ operacja: "dodaj", id: "a" });

  expect(elementy.znajdz("a")!.element).toMatchObject({ x: 70 });
});

it("zmiany elementu, którego dodanie serwer odrzucił, są niewykonalne", () => {
  const dodanie = wykonana({ operacja: "dodaj", element: kropka("a") });
  const przesuniecie = wykonana({ operacja: "przesun", id: "a", x: 500, y: 0 });
  expect(elementy.wykonalne(przesuniecie.zmiany)).toEqual(przesuniecie.zmiany);

  elementy.wycofaj(dodanie);

  expect(widoczne()).toEqual([]);
  expect(elementy.wykonalne(przesuniecie.zmiany)).toEqual([]);
});

describe("strzałka przypięta końcem do lewego boku kształtu", () => {
  const STYL = { kolor: "#000000", grubosc: 20, krycie: 100 };
  const cel = ksztaltMiedzy("cel", "prostokat", STYL, { x: 1000, y: 0 }, { x: 1200, y: 200 });
  const strzalka = strzalkaMiedzy("s", "koniec", STYL, { x: 0, y: 100 }, { x: 1000, y: 100 }, {
    koniec: { element: "cel", x: 0, y: 0.5 },
  });
  const przesunCel = (x: number) => lista({ operacja: "przesun", id: "cel", x, y: 0 });
  const koniec = () => {
    const widoczna = elementy.znajdz("s")!.element as typeof strzalka;
    return widoczna.x + widoczna.dx;
  };
  /** Strzałka tak, jak ją przysyła serwer po dopasowaniu do celu. */
  const dopasowana = (dx: number, wersja: number): Zmiana<ElementZSerwera> =>
    ({ operacja: "zmien", element: { ...strzalka, dx, kolejnosc: 1, wersja } });

  beforeEach(() => {
    elementy.przyjmij([
      dodaj({ ...strzalka, kolejnosc: 1, wersja: 1 }),
      dodaj({ ...cel, kolejnosc: 2, wersja: 1 }),
    ]);
  });

  it("idzie za nim przed odpowiedzią serwera i nie wraca ani na chwilę, gdy ta przyjdzie", () => {
    const moja = przesunCel(1500);
    elementy.wykonaj(moja);
    expect(koniec()).toBe(1500);

    rysuj.mockClear();
    elementy.przyjmij([dopasowana(1500, 2)]);
    expect(koniec()).toBe(1500);
    elementy.zatwierdz(moja, { cel: 2 }, 2);
    expect(koniec()).toBe(1500);
  });

  it("widać ją w nowym miejscu, a w dawnym nie", () => {
    elementy.wykonaj(lista({ operacja: "przesun", id: "cel", x: -2000, y: 0 }));

    expect(elementy.wObszarze({ x0: -900, y0: 90, x1: -700, y1: 110 }).map(({ id }) => id)).toEqual(["s"]);
    expect(elementy.wObszarze({ x0: 700, y0: 90, x1: 900, y1: 110 })).toEqual([]);
  });

  it("wraca razem z nim, gdy serwer odrzuci listę", () => {
    const moja = przesunCel(1500);
    elementy.wykonaj(moja);
    elementy.wycofaj(moja);

    expect(koniec()).toBe(1000);
  });

  it("jej własna zmiana z tej samej listy nie nadpisuje poprawki z serwera", () => {
    const moja = lista({ operacja: "naWierzch", id: "s" }, { operacja: "przesun", id: "cel", x: 1500, y: 0 });
    elementy.wykonaj(moja);
    elementy.przyjmij([dopasowana(1500, 2)]);
    elementy.zatwierdz(moja, { s: 1, cel: 2 }, 2);

    expect(koniec()).toBe(1500);
  });

  it("bez połączenia liczy się po każdej liście osobno, więc odpięta zostaje tam, gdzie wtedy była", () => {
    elementy.wykonaj(przesunCel(1500));
    elementy.wykonaj(lista({ operacja: "naWierzch", id: "s" }));
    elementy.wykonaj(lista({ operacja: "usun", id: "cel" }));
    expect(koniec()).toBe(1500);
    expect(elementy.znajdz("s")!.element).not.toHaveProperty("przypiecia");

    elementy.wykonaj(lista({ operacja: "przesun", id: "s", x: 10, y: 100 }));
    expect(koniec()).toBe(1510);
  });

  it("po cofnięciu usunięcia celu znów jest przypięta", () => {
    const usuniecie = lista({ operacja: "usun", id: "cel" });
    const powrot = elementy.odwroc(usuniecie);
    elementy.wykonaj(usuniecie);
    elementy.wykonaj(lista(...powrot));
    elementy.wykonaj(przesunCel(1700));

    expect(koniec()).toBe(1700);
  });

  describe("pamięta przypięcie do celu, który usunąłem bez połączenia", () => {
    const wykonaj = (...zmiany: MojaZmiana[]) => {
      const moja = lista(...zmiany);
      const odwrotne = elementy.odwroc(moja);
      elementy.wykonaj(moja);
      return { moja, cofnij: () => elementy.wykonaj(lista(...odwrotne)) };
    };
    const przypiecia = () => (elementy.znajdz("s")!.element as typeof strzalka).przypiecia;
    const usunCel = () => wykonaj({ operacja: "usun", id: "cel" });
    const idzieZaCelem = () => {
      expect(przypiecia()).toEqual(strzalka.przypiecia);
      elementy.wykonaj(przesunCel(1700));
      expect(koniec()).toBe(1700);
      expect(elementy.przypieteDo(["cel"]).map(({ element }) => element.id)).toEqual(["s"]);
    };

    it.each([["s", "cel"], ["cel", "s"]])("gdy usunąłem ich razem: najpierw %s, potem %s", (...oba) => {
      wykonaj(...oba.map((id): MojaZmiana => ({ operacja: "usun", id }))).cofnij();

      idzieZaCelem();
    });

    it("gdy w tym czasie dałem ją na wierzch", () => {
      const usuniecie = usunCel();
      const naWierzch = wykonaj({ operacja: "naWierzch", id: "s" });
      expect(przypiecia()).toBeUndefined();
      expect(elementy.przypieteDo(["cel"])).toEqual([]);
      naWierzch.cofnij();
      usuniecie.cofnij();

      idzieZaCelem();
    });

    it("gdy w tym czasie dałem ją na wierzch, a serwer odrzucił usunięcie", () => {
      const { moja } = usunCel();
      wykonaj({ operacja: "naWierzch", id: "s" });
      elementy.wycofaj(moja);

      idzieZaCelem();
    });

    it("gdy w tym czasie zmieniłem jej groty", () => {
      const usuniecie = usunCel();
      wykonaj({ operacja: "zmien", element: { ...(elementy.znajdz("s")!.element as typeof strzalka), groty: "oba" } });
      usuniecie.cofnij();

      idzieZaCelem();
      expect(elementy.znajdz("s")!.element).toMatchObject({ groty: "oba" });
    });

    it("gdy cel ruszył się, kiedy jej nie było", () => {
      const usuniecie = wykonaj({ operacja: "usun", id: "s" });
      elementy.wykonaj(przesunCel(1500));
      usuniecie.cofnij();
      expect(koniec()).toBe(1500);

      idzieZaCelem();
    });

    it("ale go nie pokazuje także po potwierdzeniu, dopóki cel nie wróci", () => {
      const strzalki = wykonaj({ operacja: "usun", id: "s" });
      const cel = usunCel();
      const powrot = lista({ operacja: "dodaj", id: "s" });
      elementy.wykonaj(powrot);
      elementy.zatwierdz(strzalki.moja, {}, 2);
      elementy.zatwierdz(cel.moja, {}, 3);
      elementy.zatwierdz(powrot, { s: 1 }, 4);
      expect(przypiecia()).toBeUndefined();
      cel.cofnij();

      idzieZaCelem();
    });

    it("ale zapomina, gdy cel wraca, a koniec leży już gdzie indziej", () => {
      const usuniecie = usunCel();
      wykonaj({ operacja: "przesun", id: "s", x: 10, y: 100 });
      usuniecie.cofnij();
      expect(przypiecia()).toBeUndefined();

      elementy.wykonaj(przesunCel(1700));
      expect(koniec()).toBe(1010);
    });
  });

  it("przywrócona jest przypięta tak, jak mówi serwer, choć usunąłem ją bez przypięcia", () => {
    const wolna = zInnymiCelami(strzalka, () => undefined);
    elementy.przyjmij([
      { operacja: "usun", id: "cel" },
      { operacja: "zmien", element: { ...wolna, kolejnosc: 1, wersja: 2 } as ElementZSerwera },
    ]);
    const usuniecie = lista({ operacja: "usun", id: "s" });
    elementy.wykonaj(usuniecie);
    elementy.zatwierdz(usuniecie, {}, 3);
    elementy.przyjmij([dodaj({ ...cel, kolejnosc: 2, wersja: 4 })]);
    const powrot = lista({ operacja: "dodaj", id: "s" });
    elementy.wykonaj(powrot);
    elementy.przyjmij([dopasowana(1000, 5)]);
    elementy.zatwierdz(powrot, { s: 1 }, 5);

    expect(elementy.znajdz("s")!.element).toMatchObject({ przypiecia: strzalka.przypiecia });
    elementy.wykonaj(przesunCel(1700));
    expect(koniec()).toBe(1700);
  });

  it("odpięta przy celu, który jest na tablicy, już za nim nie idzie", () => {
    elementy.wykonaj(lista({ operacja: "zmien", element: zInnymiCelami(strzalka, () => undefined) }));
    elementy.wykonaj(przesunCel(1700));

    expect(koniec()).toBe(1000);
  });
});
