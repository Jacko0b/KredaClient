/**
 * Ślady lasera, moje i cudze: świecące linie, które gasną od ogona i znikają. Żyją tylko tutaj, więc nie ma ich w
 * `Elementy`, w historii ani na serwerze.
 */
import { otoczenie, suma, type Obrys, type Punkt } from "./geometria";
import { NAJWIECEJ_PUNKTOW_KARTY } from "./limity";
import { utworzMalowanieSladow, ZASIEG_SLADU } from "./malowanieSladow";

/** Tyle milisekund żyje punkt śladu, a przez ostatnie GASNIE z nich się zwęża. */
const ZYJE = 2000;
const GASNIE = 1200;
/** Numer, pod którym leżą moje ślady. Karty na serwerze liczą się od 1. */
export const MOJA_KARTA = 0;

interface PunktSladu extends Punkt {
  czas: number;
}

interface Slad {
  kolor: string;
  punkty: PunktSladu[];
}

/**
 * Czy `czesc` jest dalszym ciągiem linii, czyli zaczyna się tam, gdzie ona się kończy. Jeden punkt to naciśnięcie, więc
 * zaczyna nową linię także w tym samym miejscu.
 */
export function ciagnieSieDalej(linia: Punkt[], czesc: Punkt[]): boolean {
  const koniec = linia[linia.length - 1];
  return czesc.length > 1 && czesc[0].x === koniec.x && czesc[0].y === koniec.y;
}

/**
 * `odswiez` rysuje od nowa podany obszar tablicy, a `dlugoscNaTablicy` zamienia piksele ekranu na długość na niej.
 * Klatki zamawiane są tylko, dopóki coś świeci.
 */
export function utworzSlady(odswiez: (obszar: Obrys) => void, dlugoscNaTablicy: (piksele: number) => number) {
  const slady = new Map<number, Slad[]>();
  const pomaluj = utworzMalowanieSladow();
  let klatka: number | null = null;

  function odswiezSlady(doOdswiezenia: Slad[]) {
    if (doOdswiezenia.length === 0) return;
    const margines = dlugoscNaTablicy(ZASIEG_SLADU + 1); // z pikselem zapasu na wygładzanie brzegów
    const punkty = doOdswiezenia.flatMap((slad) => slad.punkty);
    odswiez(punkty.map((punkt) => otoczenie(punkt, margines)).reduce(suma));
  }

  /** Zostawia ostatni zgasły punkt przed żywymi, bo od jego zerowej grubości zaczyna się ogon. */
  function zgas(slad: Slad, teraz: number): Slad {
    const zywy = slad.punkty.findIndex(({ czas }) => teraz - czas < ZYJE);
    return { ...slad, punkty: zywy < 0 ? [] : slad.punkty.slice(Math.max(0, zywy - 1)) };
  }

  function nastepnaKlatka() {
    klatka = null;
    const teraz = performance.now();
    for (const [karta, wlasne] of slady) {
      odswiezSlady(wlasne); // jeszcze z punktami, które właśnie zgasły
      const zostaly = wlasne.map((slad) => zgas(slad, teraz)).filter((slad) => slad.punkty.length > 0);
      if (zostaly.length > 0) slady.set(karta, zostaly);
      else slady.delete(karta);
    }
    if (slady.size > 0) klatka = requestAnimationFrame(nastepnaKlatka);
  }

  return {
    /** Dopisuje część śladu do ostatniej linii karty, jeśli ta się w niej zaczyna, a w innym razie zaczyna nową. */
    dodaj(karta: number, punkty: Punkt[], kolor: string) {
      const wlasne = slady.get(karta) ?? [];
      const ostatni = wlasne.at(-1);
      const dalszy = ostatni !== undefined && ciagnieSieDalej(ostatni.punkty, punkty);
      const czas = performance.now();
      const nowe = punkty.slice(dalszy ? 1 : 0).map(({ x, y }) => ({ x, y, czas }));
      const zajete = wlasne.reduce((ile, slad) => ile + slad.punkty.length, 0);
      if (zajete + nowe.length > NAJWIECEJ_PUNKTOW_KARTY) return;
      const slad = dalszy ? ostatni : { kolor, punkty: [] };
      slad.punkty.push(...nowe);
      if (!dalszy) slady.set(karta, [...wlasne, slad]);
      odswiezSlady([slad]);
      klatka ??= requestAnimationFrame(nastepnaKlatka);
    },
    /** Usuwa od razu ślady kart, których już nie ma na tablicy. Moje zostają. */
    zostawTylko(karty: number[]) {
      for (const [karta, wlasne] of slady) {
        if (karta === MOJA_KARTA || karty.includes(karta)) continue;
        slady.delete(karta);
        odswiezSlady(wlasne);
      }
    },
    swieca: () => slady.size > 0,
    narysuj(ctx: CanvasRenderingContext2D) {
      if (slady.size === 0) return;
      const teraz = performance.now();
      const linie = [...slady.values()].flat().map(({ kolor, punkty }) => ({
        kolor,
        punkty: punkty.map(({ x, y, czas }) => {
          const zycie = Math.min(1, Math.max(0, (ZYJE - (teraz - czas)) / GASNIE));
          return { x, y, promien: zycie / 2 };
        }),
      }));
      pomaluj(ctx, linie, dlugoscNaTablicy(1));
    },
    usun() {
      if (klatka !== null) cancelAnimationFrame(klatka);
    },
  };
}
