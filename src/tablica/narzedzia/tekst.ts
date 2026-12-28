/** Tekst: kliknięcie w tekst otwiera go do poprawy, a w inne miejsce zaczyna nowy. Przeciągnięcie nic nie robi. */
import { jestTekstem } from "../rodzaje/tekst";
import type { Narzedzie, Otoczenie, PunktWskaznika } from "./narzedzie";
import { przeciagnieto } from "./przeciaganie";

export function tekst({ dlugoscNaTablicy, trafione, pisz }: Pick<Otoczenie, "dlugoscNaTablicy" | "trafione" | "pisz">): Narzedzie {
  let poczatek: PunktWskaznika;
  let klikniecie: boolean;

  return {
    nacisnieto(punkt) {
      poczatek = punkt;
      klikniecie = true;
    },
    przesunieto(punkty) {
      if (przeciagnieto(poczatek, punkty, dlugoscNaTablicy)) klikniecie = false;
    },
    puszczono() {
      if (klikniecie) pisz(poczatek, trafione(poczatek, 0).filter(jestTekstem).at(-1));
    },
  };
}
