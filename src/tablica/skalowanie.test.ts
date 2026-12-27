/** Testy zmiany rozmiaru: przeciwległa krawędź, proporcje, najmniejszy rozmiar i różne grubości linii. */
import { expect, it } from "vitest";
import type { Polozony } from "./elementy";
import { suma, type Obrys, type Punkt } from "./geometria";
import { kreska, kreskaZPunktow } from "./rodzaje/kreska";
import { obraz, type Obraz } from "./rodzaje/obraz";
import { czescSkalowana, przeskaluj, type ZmianaRozmiaru } from "./skalowanie";

function poloz(grubosc: number, ...punkty: Punkt[]): Polozony {
  const element = kreskaZPunktow("a", { kolor: "#000000", grubosc, krycie: 100 }, punkty);
  return { element, obrys: kreska.obrys(element), kolejnosc: 1 };
}

const calosc = (elementy: Polozony[]): Obrys => elementy.map(({ obrys }) => obrys).reduce(suma);

/** Łamana 2000×1000 i linia o grubości 40, więc obrys ma po 20 zapasu. */
const LAMANA = poloz(40, { x: 0, y: 0 }, { x: 0, y: 1000 }, { x: 2000, y: 1000 });

const zmien = (elementy: Polozony[], zmiana: Partial<ZmianaRozmiaru>) =>
  przeskaluj(elementy, { uchwyt: { x: 1, y: 1 }, droga: { dx: 0, dy: 0 }, proporcje: false, najmniejszy: 80, ...zmiana });

it("część skalowana to obrys bez grubości linii", () => {
  expect(czescSkalowana([LAMANA])).toEqual({ x0: 0, y0: 0, x1: 2000, y1: 1000 });
  expect(czescSkalowana([LAMANA, poloz(100, { x: 3000, y: 500 })])).toEqual({ x0: 0, y0: 0, x1: 3000, y1: 1000 });
});

it.each<[string, Partial<ZmianaRozmiaru>, Obrys]>([
  ["prawy dolny róg", { droga: { dx: 500, dy: 300 } }, { x0: -20, y0: -20, x1: 2520, y1: 1320 }],
  ["lewy górny róg", { uchwyt: { x: -1, y: -1 }, droga: { dx: -500, dy: 300 } }, { x0: -520, y0: 280, x1: 2020, y1: 1020 }],
  ["prawy bok", { uchwyt: { x: 1, y: 0 }, droga: { dx: 500, dy: 300 } }, { x0: -20, y0: -20, x1: 2520, y1: 1020 }],
  ["górny bok", { uchwyt: { x: 0, y: -1 }, droga: { dx: 500, dy: 300 } }, { x0: -20, y0: 280, x1: 2020, y1: 1020 }],
  ["róg z proporcjami, ruch w bok", { proporcje: true, droga: { dx: 500, dy: 0 } }, { x0: -20, y0: -20, x1: 2420, y1: 1220 }],
  [
    "bok z proporcjami rośnie od środka",
    { proporcje: true, uchwyt: { x: 1, y: 0 }, droga: { dx: 1000, dy: 0 } },
    { x0: -20, y0: -270, x1: 3020, y1: 1270 },
  ],
  ["daleko za przeciwległym rogiem", { droga: { dx: -9000, dy: -9000 } }, { x0: -20, y0: -20, x1: 100, y1: 100 }],
  ["to samo z proporcjami", { proporcje: true, droga: { dx: -9000, dy: -9000 } }, { x0: -20, y0: -20, x1: 100, y1: 60 }],
])("%s", (_, zmiana, obrys) => {
  const wynik = zmien([LAMANA], zmiana);

  expect(calosc(wynik)).toEqual(obrys);
  expect(wynik[0].element).toMatchObject({ grubosc: 40 });
});

it("element mniejszy niż najmniejszy rozmiar może urosnąć, ale nie zmaleć", () => {
  const mala = poloz(40, { x: 0, y: 0 }, { x: 50, y: 30 });

  expect(zmien([mala], { droga: { dx: -900, dy: -900 } })[0].element).toEqual(mala.element);
  expect(calosc(zmien([mala], { droga: { dx: 50, dy: 30 } }))).toEqual({ x0: -20, y0: -20, x1: 120, y1: 80 });
});

it("prawie płaska kreska z proporcjami nie wystrzela, gdy wskaźnik idzie w poprzek", () => {
  const plaska = poloz(40, { x: 0, y: 0 }, { x: 2000, y: 1 });
  expect(calosc(zmien([plaska], { proporcje: true, droga: { dx: 0, dy: 1000 } })).x1).toBeLessThan(2030);
});

it("przy różnych grubościach linii przeciwległa krawędź stoi co do jednostki, a wszystko skaluje się razem", () => {
  const elementy = [LAMANA, poloz(200, { x: 300, y: 333 }, { x: 777, y: 500 }), poloz(100, { x: 0, y: 0 })];
  const przed = calosc(elementy);
  for (let dx = -2100; dx < 3000; dx += 137) {
    const prawy = calosc(zmien(elementy, { droga: { dx, dy: dx } }));
    expect([prawy.x0, prawy.y0]).toEqual([przed.x0, przed.y0]);
    const lewy = calosc(zmien(elementy, { uchwyt: { x: -1, y: -1 }, droga: { dx, dy: dx } }));
    expect([lewy.x1, lewy.y1]).toEqual([przed.x1, przed.y1]);
  }
});

it("obraz trzyma proporcje i narzuca je całemu zaznaczeniu", () => {
  const element: Obraz = { id: "b", rodzaj: "obraz", skrot: "s", x: 0, y: 0, szerokosc: 1000, wysokosc: 500 };
  const zObrazem = [LAMANA, { element, obrys: obraz.obrys(element), kolejnosc: 2 }];

  const wynik = zmien(zObrazem, { droga: { dx: 500, dy: 0 } });

  expect(wynik).toEqual(zmien(zObrazem, { proporcje: true, droga: { dx: 500, dy: 0 } }));
  expect(wynik[1].element).toMatchObject({ szerokosc: 1200, wysokosc: 600 });
});
