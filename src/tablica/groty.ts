/** Groty kilku elementów naraz: jakie mają zaznaczone linie i strzałki oraz co zmienić, żeby wszystkie miały takie same. */
import type { MojaZmiana } from "./elementy";
import type { ElementTablicy } from "./rodzaje";
import type { Groty, Strzalka } from "./rodzaje/strzalka";

/** Null, gdy wśród elementów jest coś innego niż linie i strzałki albo nie ma żadnego. */
export type WspolneGroty = Groty | "rozne" | null;

export function wspolneGroty(elementy: ElementTablicy[]): WspolneGroty {
  if (elementy.length === 0 || !elementy.every(jestStrzalka)) return null;
  const [{ groty }] = elementy;
  return elementy.every((strzalka) => strzalka.groty === groty) ? groty : "rozne";
}

/** Bez strzałek, które już mają takie groty. */
export function zmianyGrotow(elementy: ElementTablicy[], groty: Groty): MojaZmiana[] {
  return elementy
    .filter(jestStrzalka)
    .filter((strzalka) => strzalka.groty !== groty)
    .map((strzalka) => ({ operacja: "zmien", element: { ...strzalka, groty } }));
}

function jestStrzalka(element: ElementTablicy): element is Strzalka {
  return element.rodzaj === "strzalka";
}
