/**
 * Przeciąganie, które tworzy element między miejscem naciśnięcia a wskaźnikiem. Wspólne dla kształtów i strzałek. Inni widzą
 * element po puszczeniu.
 */
import { suma } from "../geometria";
import { rodzajElementu, type ElementTablicy } from "../rodzaje";
import type { Narzedzie, Otoczenie, PunktWskaznika } from "./narzedzie";
import { przeciagnieto } from "./przeciaganie";

export function rozciaganie(
  otoczenie: Otoczenie,
  utworz: (id: string, poczatek: PunktWskaznika, wskaznik: PunktWskaznika) => ElementTablicy,
): Narzedzie {
  let poczatek: PunktWskaznika;
  let id: string;
  /** Null, dopóki wskaźnik jest tak blisko początku, że puszczenie nic nie doda. */
  let rozciagany: ElementTablicy | null;

  function pokaz(nowy: ElementTablicy | null) {
    const obrysy = [rozciagany, nowy].flatMap((pokazany) => (pokazany ? [rodzajElementu(pokazany).obrys(pokazany)] : []));
    rozciagany = nowy;
    if (obrysy.length > 0) otoczenie.pokazNaZywo(nowy ? [nowy] : [], obrysy.reduce(suma));
  }

  return {
    nacisnieto(punkt) {
      poczatek = punkt;
      id = crypto.randomUUID();
      rozciagany = null;
    },
    przesunieto(punkty) {
      const teraz = punkty.at(-1);
      if (!teraz) return;
      pokaz(przeciagnieto(poczatek, [teraz], otoczenie.dlugoscNaTablicy) ? utworz(id, poczatek, teraz) : null);
    },
    puszczono() {
      const gotowy = rozciagany;
      pokaz(null);
      if (gotowy) otoczenie.wykonaj([[{ operacja: "dodaj", element: gotowy }]]);
    },
  };
}
