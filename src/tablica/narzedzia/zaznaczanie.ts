/** Zaznaczanie: kliknięcie zaznacza element, a przeciągnięcie go przesuwa. Inni widzą nowe miejsce po puszczeniu. */
import { odleglosc, type Punkt } from "../geometria";
import { rodzajElementu, type ElementTablicy } from "../rodzaje";
import type { Narzedzie, Otoczenie, PunktWskaznika } from "./narzedzie";

// W pikselach ekranu.
const PROMIEN = 6;
const PROMIEN_PALCA = 22;
/** Dopóki wskaźnik nie odejdzie dalej, to jeszcze kliknięcie. */
const PROG_PRZESUWANIA = 5;

export function zaznaczanie(otoczenie: Otoczenie): Narzedzie {
  let poczatek: Punkt;
  /** Czy naciśnięto miejsce, w którym nie ma żadnego elementu. */
  let puste = false;
  /** Elementy z chwili naciśnięcia, które pójdą za wskaźnikiem. */
  let zlapane: ElementTablicy[] = [];
  /** Droga od naciśnięcia. Null, dopóki to kliknięcie. */
  let droga: { dx: number; dy: number } | null = null;

  function najwyzszyPod(punkt: PunktWskaznika): ElementTablicy | undefined {
    const wPromieniu = (piksele: number) => otoczenie.trafione(punkt, otoczenie.dlugoscNaTablicy(piksele)).at(-1);
    return wPromieniu(PROMIEN) ?? (punkt.palec ? wPromieniu(PROMIEN_PALCA) : undefined);
  }

  /** Złapane elementy w nowym miejscu, bez tych, które ktoś w tym czasie usunął. */
  function przeniesione(dx: number, dy: number): ElementTablicy[] {
    const nadalZaznaczone = new Set(otoczenie.zaznaczone().map(({ id }) => id));
    return zlapane
      .filter(({ id }) => nadalZaznaczone.has(id))
      .map((element) => rodzajElementu(element).przesun(element, dx, dy));
  }

  return {
    nacisnieto(punkt) {
      poczatek = punkt;
      droga = null;
      const trafiony = najwyzszyPod(punkt);
      puste = !trafiony;
      if (trafiony) otoczenie.zaznacz([trafiony.id]);
      // W cienką kreskę trudno trafić drugi raz, więc zaznaczoną można złapać za całe wnętrze ramki.
      zlapane = trafiony || otoczenie.wRamce(punkt) ? otoczenie.zaznaczone() : [];
    },
    przesunieto(punkty) {
      const teraz = punkty.at(-1);
      if (!teraz) return;
      const prog = otoczenie.dlugoscNaTablicy(PROG_PRZESUWANIA);
      if (!droga && punkty.every((punkt) => odleglosc(poczatek, punkt) <= prog)) return;
      droga = { dx: teraz.x - poczatek.x, dy: teraz.y - poczatek.y };
      otoczenie.przenies(przeniesione(droga.dx, droga.dy));
    },
    puszczono() {
      if (puste && (!droga || zlapane.length === 0)) {
        otoczenie.zaznacz([]);
        return;
      }
      if (!droga) return;
      const zmienione = droga.dx === 0 && droga.dy === 0 ? [] : przeniesione(droga.dx, droga.dy);
      if (zmienione.length > 0) otoczenie.wykonaj([zmienione.map((element) => ({ operacja: "zmien", element }))]);
      otoczenie.przenies([]); // dopiero po zmianie, bo inaczej element mignąłby w starym miejscu
    },
  };
}
