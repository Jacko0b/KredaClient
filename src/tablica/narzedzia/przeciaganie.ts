/**
 * Odróżnia kliknięcie od przeciągnięcia: wspólny próg i nakładka na narzędzie, która z uruchomieniem go czeka, aż
 * naciśnięcie okaże się przeciągnięciem.
 */
import { odleglosc, type Punkt } from "../geometria";
import type { Narzedzie, PunktWskaznika } from "./narzedzie";

/** W pikselach ekranu. Dopóki wskaźnik nie odejdzie dalej, to jeszcze kliknięcie. */
export const PROG_PRZECIAGANIA = 5;

export function przeciagnieto(
  poczatek: Punkt,
  punkty: Punkt[],
  dlugoscNaTablicy: (piksele: number) => number,
): boolean {
  const prog = dlugoscNaTablicy(PROG_PRZECIAGANIA);
  return punkty.some((punkt) => odleglosc(poczatek, punkt) > prog);
}

/**
 * Do jednego ruchu. Kliknięcie nie dociera do narzędzia wcale, a przeciągnięcie dostaje całe, od miejsca naciśnięcia.
 */
export function dopieroPoPrzeciagnieciu(
  narzedzie: Narzedzie,
  dlugoscNaTablicy: (piksele: number) => number,
): Narzedzie {
  let poczatek: PunktWskaznika;
  /** Punkty zebrane, dopóki to może być kliknięcie. Null, gdy narzędzie już ruszyło. */
  let zebrane: PunktWskaznika[] | null = [];
  return {
    tylkoPokazuje: narzedzie.tylkoPokazuje,
    nacisnieto(punkt) {
      poczatek = punkt;
    },
    przesunieto(punkty) {
      if (!zebrane) return narzedzie.przesunieto(punkty);
      zebrane.push(...punkty);
      if (!przeciagnieto(poczatek, punkty, dlugoscNaTablicy)) return;
      narzedzie.nacisnieto(poczatek);
      narzedzie.przesunieto(zebrane);
      zebrane = null;
    },
    puszczono() {
      if (!zebrane) narzedzie.puszczono();
    },
  };
}
