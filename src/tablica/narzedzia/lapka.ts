/** Łapka: łapie miejsce tablicy pod wskaźnikiem i trzyma je pod nim przez cały ruch. */
import type { Punkt } from "../geometria";
import type { Narzedzie, Otoczenie } from "./narzedzie";

export function lapka({ przesunWidok }: Pick<Otoczenie, "przesunWidok">): Narzedzie {
  let zlapane: Punkt;

  return {
    przesuwaWidok: true,
    nacisnieto(punkt) {
      zlapane = punkt;
    },
    // Liczone od miejsca złapania, więc zaokrąglenia się nie sumują.
    przesunieto(punkty) {
      const teraz = punkty[punkty.length - 1];
      przesunWidok(zlapane.x - teraz.x, zlapane.y - teraz.y);
    },
    puszczono() {},
  };
}
