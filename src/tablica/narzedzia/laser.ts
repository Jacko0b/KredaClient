/** Laser: pokazuje miejsce świecącym śladem, który sam gaśnie. Niczego na tablicy nie zmienia. */
import type { Punkt } from "../geometria";
import type { Narzedzie, Otoczenie } from "./narzedzie";

export function laser({ swiec }: Pick<Otoczenie, "swiec">): Narzedzie {
  let ostatni: Punkt;

  return {
    tylkoPokazuje: true,
    nacisnieto(punkt) {
      ostatni = punkt;
      swiec([punkt]);
    },
    przesunieto(punkty) {
      swiec([ostatni, ...punkty]);
      ostatni = punkty.at(-1) ?? ostatni;
    },
    puszczono() {},
  };
}
