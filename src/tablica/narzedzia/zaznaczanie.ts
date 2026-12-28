/**
 * Zaznaczanie: kliknięcie zaznacza element, a podwójne otwiera tekst do poprawy. Przeciągnięcie przesuwa zaznaczone albo za
 * uchwyt zmienia im rozmiar, a z pustego miejsca albo z Shiftem ciągnie ramkę wybierania. Inni widzą wynik po puszczeniu.
 */
import type { MojaZmiana, Polozony } from "../elementy";
import { odleglosc, prostokat, tenSamObrys, type Odcinek, type Punkt } from "../geometria";
import type { ElementTablicy } from "../rodzaje";
import { jestTekstem } from "../rodzaje/tekst";
import type { DowolnyUchwyt } from "../uchwyty";
import type { Narzedzie, Otoczenie, PunktWskaznika, Zlapane } from "./narzedzie";
import { PROG_PRZECIAGANIA, przeciagnieto } from "./przeciaganie";

// W pikselach ekranu.
const PROMIEN = 6;
const PROMIEN_UCHWYTU = 10;
const PROMIEN_PALCA = 22;
/** Do takiego boku albo długości linii można zmniejszyć zaznaczenie, nie licząc grubości linii. */
const NAJMNIEJSZY_BOK = 8;

/** Najdłużej tyle milisekund mija między kliknięciami, które razem są podwójnym. */
const PODWOJNE = 400;

/** Kliknięcie w element, od którego może się zacząć podwójne. */
interface Klikniecie {
  id: string;
  miejsce: Punkt;
  kiedy: number;
}

export function zaznaczanie(otoczenie: Otoczenie): Narzedzie {
  /** Miejsce naciśnięcia. Ono też mówi, czy Shift zmienia zaznaczenie. */
  let poczatek: PunktWskaznika;
  /** Element pod wskaźnikiem w chwili naciśnięcia. */
  let trafiony: ElementTablicy | undefined;
  /** Przeciągnięcie zmienia rozmiar uchwytem, przesuwa zaznaczone, a gdy nic nie złapało, ciągnie ramkę. */
  let zlapane: DowolnyUchwyt | "element" | null = null;
  /** Droga od naciśnięcia. Null, dopóki to kliknięcie. */
  let droga: Odcinek | null = null;
  let poprzednie: Klikniecie | null = null;

  function najwyzszyPod(punkt: PunktWskaznika): ElementTablicy | undefined {
    const wPromieniu = (piksele: number) => otoczenie.trafione(punkt, otoczenie.dlugoscNaTablicy(piksele)).at(-1);
    return wPromieniu(PROMIEN) ?? (punkt.palec ? wPromieniu(PROMIEN_PALCA) : undefined);
  }

  function lap(punkt: PunktWskaznika, element: ElementTablicy | undefined): DowolnyUchwyt | "element" | null {
    const promien = otoczenie.dlugoscNaTablicy(punkt.palec ? PROMIEN_PALCA : PROMIEN_UCHWYTU);
    const uchwyt = otoczenie.uchwytPod(punkt, promien);
    if (uchwyt) return uchwyt;
    // W cienką kreskę trudno trafić drugi raz, więc zaznaczone można złapać za całe wnętrze ramki.
    return !punkt.shift && (element || otoczenie.wRamce(punkt)) ? "element" : null;
  }

  /** Liczy je narzędzie, bo po dotknięciu płótna przeglądarka nie zgłasza `dblclick`. */
  function podwojne(przed: Klikniecie | null, teraz: Klikniecie): boolean {
    if (przed?.id !== teraz.id || teraz.kiedy - przed.kiedy > PODWOJNE) return false;
    const najdalej = otoczenie.dlugoscNaTablicy(poczatek.palec ? PROMIEN_PALCA : PROG_PRZECIAGANIA);
    return odleglosc(przed.miejsce, teraz.miejsce) <= najdalej;
  }

  function kliknij(przed: Klikniecie | null) {
    if (poczatek.shift) {
      if (trafiony) otoczenie.przelacz(trafiony.id);
    } else if (trafiony) {
      const teraz = { id: trafiony.id, miejsce: poczatek, kiedy: performance.now() };
      if (jestTekstem(trafiony) && podwojne(przed, teraz)) return otoczenie.pisz(poczatek, trafiony);
      poprzednie = teraz;
      otoczenie.zaznacz([trafiony.id]);
    }
    // Kto nie trafił w uchwyt na tyle, żeby go pociągnąć, nie chce stracić zaznaczenia.
    else if (!jestUchwytem(zlapane)) otoczenie.zaznacz([]);
  }

  function rusz(teraz: PunktWskaznika, przebyta: Odcinek) {
    if (jestUchwytem(zlapane)) {
      const najmniejszy = otoczenie.dlugoscNaTablicy(NAJMNIEJSZY_BOK);
      otoczenie.zmienRozmiar({ uchwyt: zlapane, droga: przebyta, rowno: teraz.shift ?? false, najmniejszy });
    } else if (zlapane) otoczenie.przenies(przebyta);
    else otoczenie.wybieraj(prostokat(poczatek, teraz), poczatek.shift);
  }

  function zapisz(przebyta: Odcinek) {
    const ruszane = otoczenie.ruszane();
    if (ruszane) {
      const { zlapane: przed, rysowane: po } = ruszane;
      const zmiany = jestUchwytem(zlapane) ? zmianyRozmiaru(przed, po) : przesuniecia(przed, przebyta);
      if (zmiany.length > 0) otoczenie.wykonaj([zmiany]);
    }
    otoczenie.przestanRuszac(); // dopiero po zmianie, bo inaczej elementy mignęłyby w dawnym stanie
  }

  return {
    zlapie(punkt) {
      const zlapie = lap(punkt, najwyzszyPod(punkt));
      return jestUchwytem(zlapie) ? kierunek(zlapie) : zlapie;
    },
    nacisnieto(punkt) {
      poczatek = punkt;
      droga = null;
      trafiony = najwyzszyPod(punkt);
      zlapane = lap(punkt, trafiony);
      if (zlapane === "element" && trafiony && !otoczenie.zaznaczony(trafiony.id)) otoczenie.zaznacz([trafiony.id]);
    },
    przesunieto(punkty) {
      const teraz = punkty.at(-1);
      if (!teraz) return;
      if (!droga && !przeciagnieto(poczatek, punkty, otoczenie.dlugoscNaTablicy)) return;
      droga = { dx: teraz.x - poczatek.x, dy: teraz.y - poczatek.y };
      rusz(teraz, droga);
    },
    puszczono() {
      const przed = poprzednie;
      poprzednie = null; // liczą się tylko kliknięcia zaraz po sobie, bez ruchu pomiędzy
      if (!droga) kliknij(przed);
      else if (zlapane) zapisz(droga);
      else otoczenie.wybieraj(null);
    },
  };
}

function jestUchwytem(zlapane: DowolnyUchwyt | "element" | null): zlapane is DowolnyUchwyt {
  return zlapane !== null && zlapane !== "element";
}

function kierunek(uchwyt: DowolnyUchwyt): Zlapane {
  if (typeof uchwyt === "string") return "koniecLinii";
  const { x, y } = uchwyt;
  if (x === 0) return "ns";
  if (y === 0) return "ew";
  return x === y ? "nwse" : "nesw";
}

function przesuniecia(elementy: Polozony[], { dx, dy }: Odcinek): MojaZmiana[] {
  if (dx === 0 && dy === 0) return [];
  return elementy.map(({ element: { id, x, y } }) => ({ operacja: "przesun", id, x: x + dx, y: y + dy }));
}

/** Bez elementów, których rozmiar i miejsce się nie zmieniły. */
function zmianyRozmiaru(przed: Polozony[], po: Polozony[]): MojaZmiana[] {
  return po
    .filter(({ obrys }, i) => !tenSamObrys(obrys, przed[i].obrys))
    .map(({ element }) => ({ operacja: "zmien", element }));
}
