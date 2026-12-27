/** Spis rodzajów elementów. Nowy rodzaj to nowy plik obok i dwa wpisy tutaj: w typie i w spisie. */
import { kreska, type Kreska } from "./kreska";
import { ksztalt, type Ksztalt } from "./ksztalt";
import { obraz, type Obraz } from "./obraz";
import type { Rodzaj } from "./rodzaj";

export type ElementTablicy = Kreska | Ksztalt | Obraz;

const rodzaje: Record<ElementTablicy["rodzaj"], Rodzaj<ElementTablicy>> = { kreska, ksztalt, obraz };

export function rodzajElementu(element: ElementTablicy): Rodzaj<ElementTablicy> {
  return rodzaje[element.rodzaj];
}
