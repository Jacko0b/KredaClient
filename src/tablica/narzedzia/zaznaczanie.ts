/**
 * Zaznaczanie: kliknięcie zaznacza element, przeciągnięcie przesuwa zaznaczone, a z pustego miejsca albo z Shiftem ciągnie
 * ramkę wybierania. Inni widzą nowe miejsce po puszczeniu.
 */
import { prostokat, type Odcinek } from "../geometria";
import type { ElementTablicy } from "../rodzaje";
import type { Narzedzie, Otoczenie, PunktWskaznika } from "./narzedzie";
import { przeciagnieto } from "./przeciaganie";

// W pikselach ekranu.
const PROMIEN = 6;
const PROMIEN_PALCA = 22;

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

  /** W cienką kreskę trudno trafić drugi raz, więc zaznaczone można złapać za całe wnętrze ramki. */
  function lapie(punkt: PunktWskaznika, element: ElementTablicy | undefined): boolean {
    return !punkt.shift && (element !== undefined || otoczenie.wRamce(punkt));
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
    zlapie: (punkt) => lapie(punkt, najwyzszyPod(punkt)),
    nacisnieto(punkt) {
      poczatek = punkt;
      droga = null;
      trafiony = najwyzszyPod(punkt);
      if (!punkt.shift && trafiony && !otoczenie.zaznaczony(trafiony.id)) otoczenie.zaznacz([trafiony.id]);
      przesuwa = lapie(punkt, trafiony);
    },
    przesunieto(punkty) {
      const teraz = punkty.at(-1);
      if (!teraz) return;
      if (!droga && !przeciagnieto(poczatek, punkty, otoczenie.dlugoscNaTablicy)) return;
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
