/**
 * Zaznaczanie: kliknięcie zaznacza element, przeciągnięcie przesuwa zaznaczone, a z pustego miejsca albo z Shiftem ciągnie
 * ramkę wybierania. Inni widzą nowe miejsce po puszczeniu.
 */
import { odleglosc, prostokat, type Odcinek } from "../geometria";
import type { ElementTablicy } from "../rodzaje";
import type { Narzedzie, Otoczenie, PunktWskaznika } from "./narzedzie";

// W pikselach ekranu.
const PROMIEN = 6;
const PROMIEN_PALCA = 22;
/** Dopóki wskaźnik nie odejdzie dalej, to jeszcze kliknięcie. */
const PROG_PRZESUWANIA = 5;

export function zaznaczanie(otoczenie: Otoczenie): Narzedzie {
  /** Miejsce naciśnięcia. Ono też mówi, czy liczy się Shift. */
  let poczatek: PunktWskaznika;
  /** Element pod wskaźnikiem w chwili naciśnięcia. */
  let trafiony: ElementTablicy | undefined;
  /** Czy przeciągnięcie przesuwa zaznaczone, zamiast ciągnąć ramkę. */
  let przesuwa = false;
  /** Droga od naciśnięcia. Null, dopóki to kliknięcie. */
  let droga: Odcinek | null = null;

  function najwyzszyPod(punkt: PunktWskaznika): ElementTablicy | undefined {
    const wPromieniu = (piksele: number) => otoczenie.trafione(punkt, otoczenie.dlugoscNaTablicy(piksele)).at(-1);
    return wPromieniu(PROMIEN) ?? (punkt.palec ? wPromieniu(PROMIEN_PALCA) : undefined);
  }

  function kliknij() {
    if (!poczatek.shift) otoczenie.zaznacz(trafiony ? [trafiony.id] : []);
    else if (trafiony) otoczenie.przelacz(trafiony.id);
  }

  function zapiszPrzesuniecie({ dx, dy }: Odcinek) {
    const przeniesione = dx === 0 && dy === 0 ? [] : otoczenie.przenoszone();
    if (przeniesione.length > 0) {
      otoczenie.wykonaj([przeniesione.map(({ id, x, y }) => ({ operacja: "przesun", id, x: x + dx, y: y + dy }))]);
    }
    otoczenie.przenies(null); // dopiero po zmianie, bo inaczej elementy mignęłyby w starym miejscu
  }

  return {
    nacisnieto(punkt) {
      poczatek = punkt;
      droga = null;
      trafiony = najwyzszyPod(punkt);
      if (!punkt.shift && trafiony && !otoczenie.zaznaczony(trafiony.id)) otoczenie.zaznacz([trafiony.id]);
      // W cienką kreskę trudno trafić drugi raz, więc zaznaczone można złapać za całe wnętrze ramki.
      przesuwa = !punkt.shift && (trafiony !== undefined || otoczenie.wRamce(punkt));
    },
    przesunieto(punkty) {
      const teraz = punkty.at(-1);
      if (!teraz) return;
      const prog = otoczenie.dlugoscNaTablicy(PROG_PRZESUWANIA);
      if (!droga && punkty.every((punkt) => odleglosc(poczatek, punkt) <= prog)) return;
      droga = { dx: teraz.x - poczatek.x, dy: teraz.y - poczatek.y };
      if (przesuwa) otoczenie.przenies(droga);
      else otoczenie.wybieraj(prostokat(poczatek, teraz), poczatek.shift);
    },
    puszczono() {
      if (!droga) kliknij();
      else if (przesuwa) zapiszPrzesuniecie(droga);
      else otoczenie.wybieraj(null);
    },
  };
}
