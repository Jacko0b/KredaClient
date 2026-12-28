/**
 * Zaznaczanie: kliknięcie zaznacza element, przeciągnięcie przesuwa zaznaczone albo za uchwyt zmienia im rozmiar,
 * a z pustego miejsca albo z Shiftem ciągnie ramkę wybierania. Inni widzą wynik po puszczeniu.
 */
import type { MojaZmiana, Polozony } from "../elementy";
import { prostokat, tenSamObrys, type Odcinek } from "../geometria";
import { NAJMNIEJSZY_BOK, PROMIEN_PALCA, promienLapania } from "../promienie";
import { teSameCele } from "../przypiecia";
import { rodzajElementu, type ElementTablicy } from "../rodzaje";
import type { DowolnyUchwyt } from "../uchwyty";
import type { Narzedzie, Otoczenie, PunktWskaznika, Zlapane } from "./narzedzie";
import { przeciagnieto } from "./przeciaganie";

/** W pikselach ekranu. */
const PROMIEN = 6;

export function zaznaczanie(otoczenie: Otoczenie): Narzedzie {
  /** Miejsce naciśnięcia. Ono też mówi, czy Shift zmienia zaznaczenie. */
  let poczatek: PunktWskaznika;
  /** Element pod wskaźnikiem w chwili naciśnięcia. */
  let trafiony: ElementTablicy | undefined;
  /** Przeciągnięcie zmienia rozmiar uchwytem, przesuwa zaznaczone, a gdy nic nie złapało, ciągnie ramkę. */
  let zlapane: DowolnyUchwyt | "element" | null = null;
  /** Droga od naciśnięcia. Null, dopóki to kliknięcie. */
  let droga: Odcinek | null = null;

  function najwyzszyPod(punkt: PunktWskaznika): ElementTablicy | undefined {
    const wPromieniu = (piksele: number) => otoczenie.trafione(punkt, otoczenie.dlugoscNaTablicy(piksele)).at(-1);
    return wPromieniu(PROMIEN) ?? (punkt.palec ? wPromieniu(PROMIEN_PALCA) : undefined);
  }

  function lap(punkt: PunktWskaznika, element: ElementTablicy | undefined): DowolnyUchwyt | "element" | null {
    const promien = otoczenie.dlugoscNaTablicy(promienLapania(punkt));
    const uchwyt = otoczenie.uchwytPod(punkt, promien);
    if (uchwyt) return uchwyt;
    // W cienką kreskę trudno trafić drugi raz, więc zaznaczone można złapać za całe wnętrze ramki.
    return !punkt.shift && (element || otoczenie.wRamce(punkt)) ? "element" : null;
  }

  function kliknij() {
    if (poczatek.shift) {
      if (trafiony) otoczenie.przelacz(trafiony.id);
    } else if (trafiony) otoczenie.zaznacz([trafiony.id]);
    // Kto nie trafił w uchwyt na tyle, żeby go pociągnąć, nie chce stracić zaznaczenia.
    else if (!jestUchwytem(zlapane)) otoczenie.zaznacz([]);
  }

  function rusz(teraz: PunktWskaznika, przebyta: Odcinek) {
    if (jestUchwytem(zlapane)) {
      otoczenie.zmienRozmiar({
        uchwyt: zlapane,
        droga: przebyta,
        rowno: teraz.shift ?? false,
        najmniejszy: otoczenie.dlugoscNaTablicy(NAJMNIEJSZY_BOK),
        zasieg: otoczenie.dlugoscNaTablicy(promienLapania(teraz)),
      });
    } else if (zlapane) otoczenie.przenies(przebyta);
    else otoczenie.wybieraj(prostokat(poczatek, teraz), poczatek.shift);
  }

  function zapisz(przebyta: Odcinek) {
    const ruszane = otoczenie.ruszane();
    if (ruszane) {
      const { zlapane: przed, rysowane: po } = ruszane;
      const zmiany = jestUchwytem(zlapane) ? zmianyRozmiaru(zlapane, przed, po) : przesuniecia(przed, po, przebyta);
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
      if (!droga) kliknij();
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

/** Strzałka, która odpięła się w ruchu, zmienia się w całości, bo samo przesunięcie nie rusza przypięć. */
function przesuniecia(przed: Polozony[], po: Polozony[], { dx, dy }: Odcinek): MojaZmiana[] {
  if (dx === 0 && dy === 0) return [];
  return po.map(({ element }, i) => {
    const { id, x, y } = element;
    if (teSameCele(element, przed[i].element)) return { operacja: "przesun", id, x: x + dx, y: y + dy };
    return { operacja: "zmien", element: rodzajElementu(element).przesun(element, dx, dy) };
  });
}

/** Bez elementów, których rozmiar, miejsce i przypięcia się nie zmieniły. */
function zmianyRozmiaru(uchwyt: DowolnyUchwyt, przed: Polozony[], po: Polozony[]): MojaZmiana[] {
  const wMiejscu = ({ obrys }: Polozony, i: number) => tenSamObrys(obrys, przed[i].obrys);
  // Ramka, która wróciła do dawnego rozmiaru, tak jak elementy odłożone na miejsce, nie odpina strzałek.
  if (typeof uchwyt === "object" && po.every(wMiejscu)) return [];
  return po
    .filter((polozony, i) => !wMiejscu(polozony, i) || !teSameCele(polozony.element, przed[i].element))
    .map(({ element }) => ({ operacja: "zmien", element }));
}
