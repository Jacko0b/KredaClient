/** Testy uchwytów na końcach linii: gdzie stoją, co łapią i dokąd trafia ciągnięty koniec. */
import { expect, it } from "vitest";
import type { Punkt } from "./geometria";
import { koniecPod, przesunKoniec, srodkiUchwytow } from "./konceLinii";
import { strzalka, strzalkaMiedzy, type Strzalka } from "./rodzaje/strzalka";
import type { ZmianaRozmiaru } from "./skalowanie";

const STYL = { kolor: "#000000", grubosc: 30, krycie: 100 };
const linia = (dlugosc: number) => ({ poczatek: { x: 0, y: 0 }, koniec: { x: dlugosc, y: 0 } });

it("uchwyty stoją 8 px za końcami, na przedłużeniu linii", () => {
  expect(srodkiUchwytow({ poczatek: { x: 0, y: 0 }, koniec: { x: 300, y: 400 } }, 10)).toEqual({
    poczatek: { x: -48, y: -64 }, koniec: { x: 348, y: 464 },
  });
  expect(srodkiUchwytow(linia(0), 1)).toEqual({ poczatek: { x: -8, y: 0 }, koniec: { x: 8, y: 0 } });
});

it.each([
  ["początek", -8, 10, 10, "poczatek"],
  ["koniec", 98, 0, 10, "koniec"],
  ["obok uchwytu", 119, 0, 10, undefined],
  ["palcem z większej odległości", 119, 0, 22, "koniec"],
])("łapie: %s", (_, x, y, promien, koniec) => {
  expect(koniecPod({ x, y }, linia(100), 1, promien)).toBe(koniec);
});

it("środkowa jedna trzecia krótkiej linii zostaje do przesuwania całości, także palcem", () => {
  const zlapane = [4, 9, 10, 15, 20, 21, 26].map((x) => koniecPod({ x, y: 0 }, linia(30), 1, 22));
  expect(zlapane).toEqual(["poczatek", "poczatek", undefined, undefined, undefined, "koniec", "koniec"]);
});

/** Końce strzałki po ciągnięciu. Nie może jej skrócić poniżej 80. */
function poCiagnieciu(od: Punkt, cel: Punkt, zmiana: Pick<ZmianaRozmiaru, "droga"> & Partial<ZmianaRozmiaru<"poczatek" | "koniec">>) {
  const element = strzalkaMiedzy("a", "koniec", STYL, od, cel);
  const polozony = { element, obrys: strzalka.obrys(element), kolejnosc: 3 };
  const [po] = przesunKoniec([polozony], { uchwyt: "koniec", rowno: false, najmniejszy: 80, zasieg: 100, ...zmiana }, () => []);
  expect(po).toMatchObject({ kolejnosc: 3, obrys: strzalka.obrys(po.element as Strzalka) });
  return strzalka.konce!.podaj(po.element as Strzalka);
}

it("ciągnięty koniec idzie o drogę wskaźnika, a drugi stoi", () => {
  const [od, cel] = [{ x: 100, y: 100 }, { x: 1000, y: 100 }];

  expect(poCiagnieciu(od, cel, { droga: { dx: -50, dy: 700 } })).toEqual({ poczatek: od, koniec: { x: 950, y: 800 } });
  expect(poCiagnieciu(od, cel, { uchwyt: "poczatek", droga: { dx: -50, dy: 700 } })).toEqual({
    poczatek: { x: 50, y: 800 }, koniec: cel,
  });
});

it("Shift prostuje względem drugiego końca", () => {
  const [od, cel] = [{ x: 0, y: 0 }, { x: 1000, y: 0 }];

  expect(poCiagnieciu(od, cel, { rowno: true, droga: { dx: -100, dy: 801 } }).koniec).toEqual({ x: 851, y: 851 });
  expect(poCiagnieciu(od, cel, { rowno: true, uchwyt: "poczatek", droga: { dx: 990, dy: 500 } }).poczatek).toEqual({
    x: 1000, y: 500,
  });
});

it("koniec zatrzymuje się przed drugim, w stronę wskaźnika, a krótszej linii nie da się skrócić, ale da się wydłużyć", () => {
  const od = { x: 0, y: 0 };

  expect(poCiagnieciu(od, { x: 1000, y: 0 }, { droga: { dx: -1000, dy: 10 } }).koniec).toEqual({ x: 0, y: 80 });
  expect(poCiagnieciu(od, { x: 1000, y: 0 }, { droga: { dx: -1000, dy: 0 } }).koniec).toEqual({ x: 80, y: 0 });
  expect(poCiagnieciu(od, { x: 50, y: 0 }, { droga: { dx: -40, dy: 0 } }).koniec).toEqual({ x: 50, y: 0 });
  expect(poCiagnieciu(od, { x: 50, y: 0 }, { droga: { dx: 10, dy: 0 } }).koniec).toEqual({ x: 60, y: 0 });
});
