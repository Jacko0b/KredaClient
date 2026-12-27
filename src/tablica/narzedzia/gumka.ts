/** Gumka: usuwa w całości każdy element, którego dotknie. Jedno przeciągnięcie to jedna zmiana, wysłana po puszczeniu. */
import { odleglosc, punktPomiedzy, type Punkt } from "../geometria";
import type { Narzedzie, Otoczenie } from "./narzedzie";

// W pikselach ekranu, więc gumka jest tak samo duża przy każdym przybliżeniu. Promień kółka kursora w
// public/gumka-kursor.svg musi być równy PROMIEN.
const PROMIEN = 10;

/**
 * Tyle elementów usuwa jedno przeciągnięcie, a następne zostają. Protokół dopuszcza wiadomość do 64 KB, a usunięcie
 * jednego elementu zajmuje w niej 64 bajty.
 */
export const NAJWIECEJ_ELEMENTOW = 1000;

export function gumka(otoczenie: Otoczenie): Narzedzie {
  let ostatni: Punkt;
  let zebrane = new Set<string>();

  function promien() {
    return otoczenie.dlugoscNaTablicy(PROMIEN);
  }

  function zbierz(punkt: Punkt) {
    for (const { id } of otoczenie.trafione(punkt, promien())) {
      if (zebrane.size < NAJWIECEJ_ELEMENTOW) zebrane.add(id);
    }
  }

  /** Sprawdza też miejsca po drodze: przy szybkim ruchu punkty są od siebie dalej niż wielkość gumki. */
  function zbierzDo(cel: Punkt) {
    const kroki = Math.max(1, Math.ceil(odleglosc(ostatni, cel) / promien()));
    for (let i = 1; i <= kroki; i++) zbierz(punktPomiedzy(ostatni, cel, i / kroki));
    ostatni = cel;
  }

  return {
    nacisnieto(punkt) {
      zebrane = new Set();
      ostatni = punkt;
      zbierz(punkt);
      otoczenie.ukryj([...zebrane]);
    },
    przesunieto(punkty) {
      punkty.forEach(zbierzDo);
      otoczenie.ukryj([...zebrane]);
    },
    puszczono() {
      if (zebrane.size === 0) return;
      otoczenie.wykonaj([[...zebrane].map((id) => ({ operacja: "usun", id }))]);
      otoczenie.ukryj([]); // dopiero po usunięciu, bo inaczej elementy mogłyby mignąć
    },
  };
}
