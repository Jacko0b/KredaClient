/**
 * Ślady lasera, moje i cudze: świecące linie, które gasną od ogona i znikają. Żyją tylko tutaj, więc nie ma ich w
 * `Elementy`, w historii ani na serwerze.
 */
import { czescWspolna, suma, type Obrys, type Punkt } from "./geometria";
import { narysujZKryciem } from "./krycie";
import { wypelnijLinie } from "./wypelnienie";

/** Tyle milisekund żyje punkt śladu, a przez ostatnie GASNIE z nich się zwęża. */
const ZYJE = 2000;
const GASNIE = 1200;
/** Tyle najwyżej pokazujemy na żywo z jednej karty: punktów śladu i, osobno, punktów rysowanych kresek. */
export const NAJWIECEJ_PUNKTOW_KARTY = 5000;
/** Numer, pod którym leżą moje ślady. Karty na serwerze liczą się od 1. */
export const MOJA_KARTA = 0;

// Od spodu. Szerokości w pikselach ekranu, więc ślad jest tak samo gruby przy każdym przybliżeniu. Bez `kolor`: barwa osoby.
const WARSTWY: { szerokosc: number; krycie: number; kolor?: string }[] = [
  { szerokosc: 18, krycie: 25 },
  { szerokosc: 6, krycie: 100 },
  { szerokosc: 2, krycie: 90, kolor: "#ffffff" },
];
const PROMIEN = Math.max(...WARSTWY.map(({ szerokosc }) => szerokosc)) / 2;

interface PunktSladu extends Punkt {
  czas: number;
}

interface Slad {
  kolor: string;
  punkty: PunktSladu[];
}

/** Czy części można połączyć w jedną linię: `punkty` zaczynają się tam, gdzie kończy się `linia`. */
export function ciagnieSieDalej(linia: Punkt[], [poczatek]: Punkt[]): boolean {
  const koniec = linia[linia.length - 1];
  return poczatek.x === koniec.x && poczatek.y === koniec.y;
}

/**
 * `odswiez` rysuje od nowa podany obszar tablicy, a `dlugoscNaTablicy` zamienia piksele ekranu na długość na niej.
 * Klatki zamawiane są tylko, dopóki coś świeci.
 */
export function utworzSlady(odswiez: (obszar: Obrys) => void, dlugoscNaTablicy: (piksele: number) => number) {
  const slady = new Map<number, Slad[]>();
  let klatka: number | null = null;

  /** Obszar, który zajmują ślady, z pikselem zapasu na wygładzanie brzegów. */
  function obrys(punkty: Punkt[], margines: number): Obrys {
    return punkty
      .map(({ x, y }) => ({ x0: x - margines, y0: y - margines, x1: x + margines, y1: y + margines }))
      .reduce(suma);
  }

  function odswiezSlady(doOdswiezenia: Slad[]) {
    if (doOdswiezenia.length === 0) return;
    const punkty = doOdswiezenia.flatMap((slad) => slad.punkty);
    odswiez(obrys(punkty, dlugoscNaTablicy(PROMIEN + 1)));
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
    narysuj(ctx: CanvasRenderingContext2D, obszar: Obrys) {
      const piksel = dlugoscNaTablicy(1);
      const teraz = performance.now();
      for (const { kolor, punkty } of [...slady.values()].flat()) {
        const widoczny = czescWspolna(obrys(punkty, (PROMIEN + 1) * piksel), obszar);
        for (const warstwa of WARSTWY) {
          const linia = punkty.map(({ x, y, czas }) => {
            const zycie = Math.min(1, Math.max(0, (ZYJE - (teraz - czas)) / GASNIE));
            return { x, y, promien: (warstwa.szerokosc / 2) * piksel * zycie };
          });
          narysujZKryciem(ctx, warstwa.krycie, widoczny, (ctx) =>
            wypelnijLinie(ctx, linia, warstwa.kolor ?? kolor, obszar),
          );
        }
      }
    },
    usun() {
      if (klatka !== null) cancelAnimationFrame(klatka);
    },
  };
}
