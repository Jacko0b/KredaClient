/** Gumka: usuwa w całości każdy element, którego dotknie. */
import { odleglosc, punktPomiedzy, type Punkt } from "../geometria";
import type { Narzedzie, Otoczenie } from "./narzedzie";

const PROMIEN = 10; // w pikselach ekranu, więc gumka jest tak samo duża przy każdym przybliżeniu

export function gumka(otoczenie: Otoczenie): Narzedzie {
  let ostatni: Punkt;

  function promien() {
    return otoczenie.dlugoscNaTablicy(PROMIEN);
  }

  function wymaz(punkt: Punkt) {
    const trafione = otoczenie.trafione(punkt, promien());
    if (trafione.length > 0) otoczenie.wykonaj(trafione.map(({ id }) => ({ operacja: "usun", id })));
  }

  /** Sprawdza też miejsca po drodze: przy szybkim ruchu punkty są od siebie dalej niż wielkość gumki. */
  function wymazDo(cel: Punkt) {
    const kroki = Math.max(1, Math.ceil(odleglosc(ostatni, cel) / promien()));
    for (let i = 1; i <= kroki; i++) wymaz(punktPomiedzy(ostatni, cel, i / kroki));
    ostatni = cel;
  }

  return {
    nacisnieto(punkt) {
      ostatni = punkt;
      wymaz(punkt);
    },
    przesunieto(punkty) {
      punkty.forEach(wymazDo);
    },
    puszczono() {},
  };
}
