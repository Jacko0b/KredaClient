/**
 * Prostokąt i koło: przeciągnięcie rozciąga kształt między miejscem naciśnięcia a wskaźnikiem. Inni widzą go po
 * puszczeniu.
 */
import { suma, type Punkt } from "../geometria";
import { ksztalt, ksztaltMiedzy, type Figura, type Ksztalt } from "../rodzaje/ksztalt";
import type { Narzedzie, Otoczenie } from "./narzedzie";
import { przeciagnieto } from "./przeciaganie";

export const prostokat = (otoczenie: Otoczenie) => rozciaganie(otoczenie, "prostokat");
export const kolo = (otoczenie: Otoczenie) => rozciaganie(otoczenie, "kolo");

function rozciaganie(otoczenie: Otoczenie, figura: Figura): Narzedzie {
  let poczatek: Punkt;
  let id: string;
  /** Null, dopóki wskaźnik jest tak blisko początku, że puszczenie nic nie doda. */
  let rozciagany: Ksztalt | null;

  function pokaz(nowy: Ksztalt | null) {
    const obrysy = [rozciagany, nowy].flatMap((pokazany) => (pokazany ? [ksztalt.obrys(pokazany)] : []));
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
      if (!przeciagnieto(poczatek, [teraz], otoczenie.dlugoscNaTablicy)) return pokaz(null);
      const rog = teraz.shift ? rogKwadratu(poczatek, teraz) : teraz;
      pokaz(ksztaltMiedzy(id, figura, otoczenie.styl, poczatek, rog));
    },
    puszczono() {
      const gotowy = rozciagany;
      pokaz(null);
      if (gotowy) otoczenie.wykonaj([[{ operacja: "dodaj", element: gotowy }]]);
    },
  };
}

/** Róg kwadratu o boku równym dłuższej z dróg, w stronę wskaźnika, a przy zerowej drodze w prawo albo w dół. */
function rogKwadratu(poczatek: Punkt, wskaznik: Punkt): Punkt {
  const [dx, dy] = [wskaznik.x - poczatek.x, wskaznik.y - poczatek.y];
  const bok = Math.max(Math.abs(dx), Math.abs(dy));
  return { x: poczatek.x + (dx < 0 ? -bok : bok), y: poczatek.y + (dy < 0 ? -bok : bok) };
}
