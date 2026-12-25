/** Zakreślacz: kreska o stałej szerokości, także penem. Zawsze jest jednym elementem. */
import type { Narzedzie, Otoczenie, PunktWskaznika } from "./narzedzie";
import { NAJWIECEJ_PUNKTOW, prowadzenieKreski, TOLERANCJA, type Uprosc } from "./prowadzenieKreski";

export function zakreslacz(otoczenie: Otoczenie): Narzedzie {
  const { nacisnieto, przesunieto, puszczono } = prowadzenieKreski(otoczenie, (punkty, uprosc) => [
    zmiescWElemencie(punkty, uprosc),
  ]);
  return {
    nacisnieto: (punkt) => nacisnieto(bezNacisku(punkt)),
    przesunieto: (punkty) => przesunieto(punkty.map(bezNacisku)),
    puszczono,
  };
}

function bezNacisku({ x, y }: PunktWskaznika): PunktWskaznika {
  return { x, y };
}

/** Kreski nie wolno podzielić, bo półprzezroczyste części byłyby w miejscu styku ciemniejsze. */
function zmiescWElemencie(punkty: PunktWskaznika[], uprosc: Uprosc): PunktWskaznika[] {
  let tolerancja = TOLERANCJA;
  let potrzebne = uprosc(punkty, tolerancja);
  while (potrzebne.length > NAJWIECEJ_PUNKTOW) {
    tolerancja *= 2;
    potrzebne = uprosc(potrzebne, tolerancja);
  }
  return potrzebne;
}
