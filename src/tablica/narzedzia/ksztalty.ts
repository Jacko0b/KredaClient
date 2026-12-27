/** Prostokąt i koło: przeciągnięcie rozciąga kształt między miejscem naciśnięcia a wskaźnikiem, z Shiftem o równych bokach. */
import type { Punkt } from "../geometria";
import { ksztaltMiedzy, type Figura } from "../rodzaje/ksztalt";
import type { Otoczenie } from "./narzedzie";
import { rozciaganie } from "./rozciaganie";

export const prostokat = (otoczenie: Otoczenie) => rysowanieFigury(otoczenie, "prostokat");
export const kolo = (otoczenie: Otoczenie) => rysowanieFigury(otoczenie, "kolo");

function rysowanieFigury(otoczenie: Otoczenie, figura: Figura) {
  return rozciaganie(otoczenie, (id, poczatek, wskaznik) => {
    const rog = wskaznik.shift ? rogKwadratu(poczatek, wskaznik) : wskaznik;
    return ksztaltMiedzy(id, figura, otoczenie.styl, poczatek, rog);
  });
}

/** Róg kwadratu o boku równym dłuższej z dróg, w stronę wskaźnika, a przy zerowej drodze w prawo albo w dół. */
function rogKwadratu(poczatek: Punkt, wskaznik: Punkt): Punkt {
  const [dx, dy] = [wskaznik.x - poczatek.x, wskaznik.y - poczatek.y];
  const bok = Math.max(Math.abs(dx), Math.abs(dy));
  return { x: poczatek.x + (dx < 0 ? -bok : bok), y: poczatek.y + (dy < 0 ? -bok : bok) };
}
