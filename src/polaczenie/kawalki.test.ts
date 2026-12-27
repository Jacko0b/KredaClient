/** Testy wersji kawałków: o co prosić po powrocie i co usunąć, gdy przyjdą różnice albo cały kawałek. */
import { beforeEach, expect, it } from "vitest";
import { Elementy, type ElementZSerwera, type Lista } from "../tablica/elementy";
import { WSZYSTKO } from "../tablica/geometria";
import { kreskaZPunktow } from "../tablica/rodzaje/kreska";
import { Kawalki } from "./kawalki";
import type { PorcjaKawalka } from "./protokol";

const BOK = 10240;
const A = { x: 0, y: 0 };
const B = { x: 1, y: 0 };

/** Kreska przez punkty o podanych x, na wysokości 5000. */
const element = (id: string, ...xy: number[]): ElementZSerwera => ({
  ...kreskaZPunktow(id, { kolor: "#000000", grubosc: 20, krycie: 100 }, xy.map((x) => ({ x, y: 5000 }))),
  kolejnosc: 1,
  wersja: 0,
});
const calosc = (numer: typeof A, wersja: number, ...elementy: ElementZSerwera[]): PorcjaKawalka =>
  ({ ...numer, wersja, odNowa: true, dalej: false, elementy, usuniete: [] });
const roznice = (numer: typeof A, wersja: number, zmiany: Partial<PorcjaKawalka>): PorcjaKawalka =>
  ({ ...calosc(numer, wersja), odNowa: false, ...zmiany });

let elementy: Elementy;
let kawalki: Kawalki;
beforeEach(() => {
  elementy = new Elementy();
  kawalki = new Kawalki(elementy);
});
const widoczne = () => elementy.wObszarze(WSZYSTKO).map(({ id }) => id).sort();
const naEkranie = (...numery: (typeof A)[]) => numery.map((numer) => ({ ...numer, widoczny: true }));
function popros(...numery: (typeof A)[]) {
  kawalki.ogladaj(naEkranie(...numery));
  return kawalki.popros();
}

it("po powrocie prosi o różnice od ostatniej wersji, jaka przyszła z kawałkiem albo po nim", () => {
  expect(popros(A, B)).toEqual({ typ: "kawalki", kawalki: [{ ...A, wersja: 0 }, { ...B, wersja: 0 }] });
  kawalki.przyjmij(calosc(A, 5));
  kawalki.podniesWersje(7); // B jest jeszcze w drodze, więc o nim to nic nie mówi

  expect(kawalki.popros()).toEqual({ typ: "kawalki", kawalki: [{ ...A, wersja: 7 }, { ...B, wersja: 0 }] });
});

it("wersja nie rośnie w trakcie kawałka i poza prośbą", () => {
  popros(A);
  kawalki.przyjmij({ ...calosc(A, 5), dalej: true });
  kawalki.podniesWersje(6);
  expect(popros(A)).toMatchObject({ kawalki: [{ wersja: 0 }] });

  kawalki.przyjmij(calosc(A, 6));
  popros(B);
  kawalki.podniesWersje(9);
  expect(popros(A)).toMatchObject({ kawalki: [{ wersja: 6 }] });
});

it("spóźnione porcje sprzed ponownej prośby o całość pomija", () => {
  popros(A);
  kawalki.przyjmij({ ...calosc(A, 5, element("a", 100)), dalej: true });
  popros(A);

  kawalki.przyjmij(roznice(A, 5, { elementy: [element("spozniony", 200)] }));

  expect(widoczne()).toEqual(["a"]);
  expect(kawalki.wczytane()).toBe(false);
});

it("cały kawałek zastępuje poprzednią treść, ale nie rusza elementu, który leży tylko w sąsiednim", () => {
  popros(A, B);
  kawalki.przyjmij(calosc(A, 5, element("stary", 100)));
  kawalki.przyjmij(calosc(B, 5, element("sasiad", BOK + 100)));

  kawalki.przyjmij(calosc(A, 9, element("nowy", 200)));

  expect(widoczne()).toEqual(["nowy", "sasiad"]);
});

it("gdy oba kawałki przychodzą od nowa, wspólny element zostaje tylko wtedy, gdy nadal jest na serwerze", () => {
  const wspolne = [element("wymazany", BOK - 100, BOK + 100), element("obecny", BOK - 100, BOK + 100)];
  popros(A, B);
  kawalki.przyjmij(calosc(A, 5, ...wspolne));
  kawalki.przyjmij(calosc(B, 5, ...wspolne));
  popros(A, B);

  kawalki.przyjmij(calosc(A, 9, wspolne[1]));
  kawalki.przyjmij(calosc(B, 9, wspolne[1]));

  expect(widoczne()).toEqual(["obecny"]);
});

it("przerwane wczytywanie całego kawałka nie zabiera elementu wspólnego z wczytanym sąsiadem", () => {
  const C = { x: 2, y: 0 };
  popros(B, C);
  kawalki.przyjmij(calosc(B, 5, element("wspolny", BOK - 100, BOK + 100)));
  kawalki.przyjmij(calosc(C, 5));
  popros(A, B, C);
  kawalki.przyjmij({ ...calosc(A, 5, element("a", 100)), dalej: true });
  expect(widoczne()).toEqual(["a", "wspolny"]);

  expect(popros(B, C)).toMatchObject({ kawalki: [{ wersja: 5 }, { wersja: 5 }] });
  kawalki.przyjmij(roznice(B, 5, {}));
  kawalki.przyjmij(roznice(C, 5, {}));

  expect(kawalki.wczytane()).toBe(true);
  expect(widoczne()).toEqual(["wspolny"]);
});

it("po ostatniej porcji całego kawałka zostaje to, co przyszło w porcjach, w zmianie i w potwierdzeniu", () => {
  popros(A);
  kawalki.przyjmij(calosc(A, 5, element("wymazany", 100), element("w porcji", 200), element("zmieniony", 300), element("moj", 400)));
  popros(A);
  kawalki.przyjmij({ ...calosc(A, 9), dalej: true });
  expect(widoczne()).toHaveLength(4);

  const moja: Lista = { id: "lista", zmiany: [{ operacja: "zmien", element: element("moj", 450) }] };
  elementy.wykonaj(moja);
  elementy.zatwierdz(moja, { moj: 1 }, 1);
  elementy.przyjmij([{ operacja: "zmien", element: element("zmieniony", 350) }]);
  kawalki.przyjmij(roznice(A, 9, { elementy: [element("w porcji", 200)] }));

  expect(widoczne()).toEqual(["moj", "w porcji", "zmieniony"]);
});

it("wersja nie rośnie, gdy po spóźnionej odpowiedzi kawałek zaczyna przychodzić jeszcze raz", () => {
  popros(A);
  popros(A);
  kawalki.przyjmij(calosc(A, 5));
  kawalki.przyjmij({ ...calosc(A, 6), dalej: true });

  kawalki.podniesWersje(7);

  expect(kawalki.wczytane()).toBe(false);
  expect(popros(A)).toMatchObject({ kawalki: [{ wersja: 0 }] });
});

it("element, który przeszedł do sąsiedniego kawałka, zostaje bez względu na kolejność odpowiedzi", () => {
  for (const kolejnosc of [[A, B], [B, A]]) {
    popros(A, B);
    kawalki.przyjmij(calosc(A, 5, element("a", 100)));
    kawalki.przyjmij(calosc(B, 5));
    const odpowiedzi = new Map([
      [A, roznice(A, 6, { usuniete: ["a"] })],
      [B, roznice(B, 6, { elementy: [element("a", BOK + 100)] })],
    ]);

    kolejnosc.forEach((numer) => kawalki.przyjmij(odpowiedzi.get(numer)!));

    expect(elementy.wObszarze(WSZYSTKO)).toMatchObject([{ id: "a", x: BOK + 100 }]);
  }
});

it("trzyma najwyżej 200 kawałków, a treść najdawniej oglądanych zapomina", () => {
  const rzad = (y: number) => Array.from({ length: 100 }, (_, x) => ({ x, y }));
  popros(...rzad(0));
  rzad(0).forEach((numer) => kawalki.przyjmij(calosc(numer, 1, element(`${numer.x}`, numer.x * BOK + 100))));
  popros(...rzad(1));
  rzad(1).forEach((numer) => kawalki.przyjmij(calosc(numer, 1)));
  expect(widoczne()).toHaveLength(100);

  popros(...rzad(2).slice(0, 10));

  expect(widoczne()).toHaveLength(90);
  expect(widoczne()).not.toContain("0");
  expect(popros({ x: 0, y: 0 }, { x: 99, y: 0 })).toMatchObject({ kawalki: [{ wersja: 0 }, { wersja: 1 }] });
});

it("moja zmiana przeżywa zapomnienie kawałka, a potwierdzona później znika z pamięci razem z następnym nadmiarem", () => {
  const rzad = (y: number, od = 0) => Array.from({ length: 100 }, (_, x) => ({ x: od + x, y }));
  const wczytaj = (numery: (typeof A)[]) => {
    popros(...numery);
    numery.forEach((numer) => kawalki.przyjmij(calosc(numer, 1)));
  };
  const moja: Lista = { id: "lista", zmiany: [{ operacja: "dodaj", element: element("moja", 100) }] };
  wczytaj(rzad(0));
  elementy.wykonaj(moja);

  wczytaj(rzad(1));
  wczytaj(rzad(2));
  expect(widoczne()).toEqual(["moja"]);
  elementy.zatwierdz(moja, { moja: 2 }, 1);
  expect(widoczne()).toEqual(["moja"]);

  wczytaj(rzad(3));
  expect(widoczne()).toEqual([]);
});

it("nie prosi drugi raz o te same kawałki, także w innej kolejności", () => {
  expect(kawalki.ogladaj(naEkranie(A, B))).toBe(true);
  expect(kawalki.ogladaj(naEkranie(B, A))).toBe(false);
  expect(kawalki.ogladaj(naEkranie(A))).toBe(true);
});

it("widocznego kawałka brakuje od chwili, gdy go widać, do jego ostatniej porcji, a brak zapasu się nie liczy", () => {
  kawalki.ogladaj([...naEkranie(A), { ...B, widoczny: false }]);
  expect(kawalki.brakujeWidocznych(), "jeszcze przed wysłaniem prośby").toBe(true);
  kawalki.popros();
  kawalki.przyjmij({ ...calosc(A, 5), dalej: true });
  expect(kawalki.brakujeWidocznych()).toBe(true);

  kawalki.przyjmij(calosc(A, 5));

  expect(kawalki.brakujeWidocznych()).toBe(false);
});

it.each([0, 5])("wczytanego kawałka w wersji %i nie brakuje, gdy karta prosi o niego ponownie", (wersja) => {
  popros(A);
  kawalki.przyjmij(calosc(A, wersja));

  popros(A, B);
  kawalki.przyjmij(calosc(B, wersja));

  expect(kawalki.wczytane(), "o A jeszcze czekamy na odpowiedź").toBe(false);
  expect(kawalki.brakujeWidocznych()).toBe(false);
});
