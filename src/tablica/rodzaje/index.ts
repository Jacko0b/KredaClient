/** Spis rodzajów elementów. Nowy rodzaj to nowy plik obok i dwa wpisy tutaj: w typie i w spisie. */
import { kreska, type Kreska } from "./kreska";
import { ksztalt, type Ksztalt } from "./ksztalt";
import type { Rodzaj } from "./rodzaj";
import { strzalka, type Strzalka } from "./strzalka";

export type ElementTablicy = Kreska | Ksztalt | Strzalka;

const rodzaje: Record<ElementTablicy["rodzaj"], Rodzaj<ElementTablicy>> = { kreska, ksztalt, strzalka };

export function rodzajElementu(element: ElementTablicy): Rodzaj<ElementTablicy> {
  return rodzaje[element.rodzaj];
}
