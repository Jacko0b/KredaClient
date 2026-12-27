/** Jak blisko trzeba trafić i jak małe rzeczy można zrobić, w pikselach ekranu. Wspólne dla zaznaczania i strzałek. */
import type { PunktWskaznika } from "./narzedzia/narzedzie";

const PROMIEN_UCHWYTU = 10;
export const PROMIEN_PALCA = 22;

/** Do takiego boku albo długości linii można zmniejszyć element, nie licząc grubości linii. */
export const NAJMNIEJSZY_BOK = 8;

/** Z takiej odległości wskaźnik łapie uchwyt, a koniec strzałki przyciąga się do obrysu. */
export function promienLapania({ palec }: PunktWskaznika): number {
  return palec ? PROMIEN_PALCA : PROMIEN_UCHWYTU;
}
