/** Ołówek: kreska z naciskiem pena. Kreskę za długą na jeden element dzieli na kilka. */
import { punktPomiedzy } from "../geometria";
import type { Narzedzie, Otoczenie, PunktWskaznika } from "./narzedzie";
import { NAJWIECEJ_PUNKTOW, prowadzenieKreski, TOLERANCJA } from "./prowadzenieKreski";

export function olowek(otoczenie: Otoczenie): Narzedzie {
  return prowadzenieKreski(otoczenie, (punkty, uprosc) => podziel(uprosc(punkty, TOLERANCJA)));
}

/**
 * Części stykają się w środku odcinka, bo tam i tak stykają się dwa łuki krzywej. Dzięki temu styk nie ma przerwy ani
 * załamania.
 */
function podziel(punkty: PunktWskaznika[]): PunktWskaznika[][] {
  const czesci: PunktWskaznika[][] = [];
  let reszta = punkty;
  while (reszta.length > NAJWIECEJ_PUNKTOW) {
    const wlasne = reszta.slice(0, NAJWIECEJ_PUNKTOW - 1);
    const dalsze = reszta.slice(NAJWIECEJ_PUNKTOW - 1);
    const styk = srodekOdcinka(wlasne[wlasne.length - 1], dalsze[0]);
    czesci.push([...wlasne, styk]);
    reszta = [styk, ...dalsze];
  }
  return [...czesci, reszta];
}

/** Protokół przyjmuje tylko liczby całkowite. */
function srodekOdcinka(od: PunktWskaznika, cel: PunktWskaznika): PunktWskaznika {
  const { x, y } = punktPomiedzy(od, cel, 0.5);
  const srodek = { x: Math.round(x), y: Math.round(y) };
  if (od.nacisk === undefined || cel.nacisk === undefined) return srodek;
  return { ...srodek, nacisk: Math.round((od.nacisk + cel.nacisk) / 2) };
}
