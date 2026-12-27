/**
 * Wygląd zaznaczenia: ramka wokół całości i jej uchwyty, uchwyty na końcach linii, obwódki pojedynczych elementów, ramka
 * wybierania i znaki przypinania strzałki. Wymiary są w pikselach ekranu, więc wszystko wygląda tak samo przy każdym
 * przybliżeniu.
 */
import { czescWspolna, nachodza, otoczenie, powieksz, prostokat, pusty, type Obrys, type Punkt } from "./geometria";
import { ODSTEP_UCHWYTU, srodkiUchwytow, type KoniecLinii } from "./konceLinii";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";
import type { Konce, Przypiecia } from "./rodzaje/rodzaj";
import { LINIA_RAMKI, liniaRamki, ODSTEP_RAMKI, srodekUchwytu, type Uchwyt } from "./uchwyty";
import { obszarWUkladzie, punktWUkladzie, type Uklad } from "./widok";

const KOLOR = "#f76c00"; // $color-front
const KOLOR_TRZYMANEGO = "#ffcc00"; // $color-active
/** Po obu stronach linii, żeby było ją widać także na pomarańczowych i ciemnych kreskach. */
const BIEL = 1;
const ROGI = 4;

/** Uchwyt w rogu. */
const KWADRAT = { bok: 12, rogi: 3 };
/** Uchwyt w środku boku leży wzdłuż niego. */
const PASTYLKA = { dlugosc: 18, grubosc: 8, rogi: 4 };
/** Średnica uchwytu na końcu linii. */
const KOLKO = 12;
/** Średnica kropki w uchwycie przypiętego końca. */
const KROPKA = 5;
/** Tak daleko od obrysu elementów może sięgać to, co narysowano, razem z wygładzonym brzegiem. Najdalej uchwyt. */
export const ZASIEG_RAMKI =
  Math.max(ODSTEP_RAMKI - LINIA_RAMKI / 2 + KWADRAT.bok / 2, ODSTEP_UCHWYTU + KOLKO / 2) + BIEL + 1;

const ODSTEP_OBWODKI = 3;
const LINIA_OBWODKI = 1;
/** Kreska i przerwa ramki wybierania. */
const PRZERYWANA = [6, 4];

/** `obszar` to część tablicy, którą widać po narysowaniu, a `gestosc` to piksele płótna na piksel ekranu. */
export function narysujRamke(ctx: CanvasRenderingContext2D, obrys: Obrys, obszar: Obrys, uklad: Uklad, gestosc: number) {
  const srodekLinii = doOkolicy(liniaRamki(obszarWUkladzie(uklad, obrys), gestosc), obszar, uklad, gestosc);
  if (pusty(srodekLinii)) return;
  const { x0, y0, x1, y1 } = srodekLinii;

  wPikselachPlotna(ctx, () => {
    ctx.roundRect(x0, y0, x1 - x0, y1 - y0, ROGI * gestosc);
    pociagnij(ctx, "#ffffff", (LINIA_RAMKI + 2 * BIEL) * gestosc);
    pociagnij(ctx, KOLOR, LINIA_RAMKI * gestosc);
  });
}

/** Uchwyty ramki wokół `obrys`. Miejsca liczy z całej ramki, a nie z przyciętej do ekranu. */
export function narysujUchwyty(
  ctx: CanvasRenderingContext2D, uchwyty: Uchwyt[], trzymany: boolean, obrys: Obrys, obszar: Obrys, uklad: Uklad, gestosc: number,
) {
  const linia = liniaRamki(obszarWUkladzie(uklad, obrys), gestosc);
  const okolica = okolicaObszaru(obszar, uklad, gestosc);
  for (const uchwyt of uchwyty) {
    const srodek = srodekUchwytu(uchwyt, linia);
    if (!nachodza(otoczenie(srodek, 0), okolica)) continue;
    const { szerokosc, wysokosc, rogi } = wymiaryUchwytu(uchwyt);
    wPikselachPlotna(ctx, () => {
      // Linia leży w całości wewnątrz wymiarów uchwytu.
      const [bokX, bokY] = [(szerokosc - LINIA_RAMKI) * gestosc, (wysokosc - LINIA_RAMKI) * gestosc];
      ctx.roundRect(srodek.x - bokX / 2, srodek.y - bokY / 2, bokX, bokY, (rogi - LINIA_RAMKI / 2) * gestosc);
      wypelnijUchwyt(ctx, trzymany, gestosc);
    });
  }
}

/** Kółka za końcami zaznaczonej linii, w miejscu ramki. Trzymany koniec, który się przypnie, ma kółko na sobie. */
export function narysujUchwytyKoncow(
  ctx: CanvasRenderingContext2D, konce: Konce, trzymany: KoniecLinii | null, przypiecia: Przypiecia, uklad: Uklad, gestosc: number,
) {
  const naPlotnie = { poczatek: punktWUkladzie(uklad, konce.poczatek), koniec: punktWUkladzie(uklad, konce.koniec) };
  const srodki = srodkiUchwytow(naPlotnie, gestosc);
  for (const ktory of ["poczatek", "koniec"] as const) {
    if (ktory === trzymany) {
      narysujKolko(ctx, przypiecia[ktory] ? naPlotnie[ktory] : srodki[ktory], true, gestosc);
      continue;
    }
    narysujKolko(ctx, srodki[ktory], false, gestosc);
    if (przypiecia[ktory]) narysujKropke(ctx, srodki[ktory], gestosc);
  }
}

/** Kółka na końcach rysowanej strzałki, które się przypną. */
export function narysujPrzypinaneKonce(ctx: CanvasRenderingContext2D, element: ElementTablicy, uklad: Uklad, gestosc: number) {
  const { konce } = rodzajElementu(element);
  if (!konce) return;
  const miejsca = konce.podaj(element);
  const przypiecia = konce.przypiecia(element);
  for (const ktory of ["poczatek", "koniec"] as const) {
    if (przypiecia[ktory]) narysujKolko(ctx, punktWUkladzie(uklad, miejsca[ktory]), true, gestosc);
  }
}

/** Linia wzdłuż obrysu elementu, do którego przypnie się prowadzony koniec strzałki. */
export function narysujKonturCelu(ctx: CanvasRenderingContext2D, element: ElementTablicy, uklad: Uklad, gestosc: number) {
  const { cel } = rodzajElementu(element);
  if (!cel) return;
  const rogi = prostokat(cel.punkt(element, { x: 0, y: 0 }), cel.punkt(element, { x: 1, y: 1 }));
  wPikselachPlotna(ctx, () => {
    cel.dodajObrys(ctx, element, obszarWUkladzie(uklad, rogi));
    pociagnij(ctx, "#ffffff", (LINIA_RAMKI + 2 * BIEL) * gestosc);
    pociagnij(ctx, KOLOR, LINIA_RAMKI * gestosc);
  });
}

function narysujKolko(ctx: CanvasRenderingContext2D, { x, y }: Punkt, trzymane: boolean, gestosc: number) {
  wPikselachPlotna(ctx, () => {
    ctx.arc(x, y, ((KOLKO - LINIA_RAMKI) / 2) * gestosc, 0, 2 * Math.PI);
    wypelnijUchwyt(ctx, trzymane, gestosc);
  });
}

function narysujKropke(ctx: CanvasRenderingContext2D, { x, y }: Punkt, gestosc: number) {
  wPikselachPlotna(ctx, () => {
    ctx.arc(x, y, (KROPKA / 2) * gestosc, 0, 2 * Math.PI);
    ctx.fillStyle = KOLOR;
    ctx.fill();
  });
}

/** Ścieżka biegnie środkiem linii uchwytu. */
function wypelnijUchwyt(ctx: CanvasRenderingContext2D, trzymany: boolean, gestosc: number) {
  pociagnij(ctx, "#ffffff", (LINIA_RAMKI + 2 * BIEL) * gestosc);
  ctx.fillStyle = trzymany ? KOLOR_TRZYMANEGO : "#ffffff";
  ctx.fill();
  pociagnij(ctx, KOLOR, LINIA_RAMKI * gestosc);
}

function wymiaryUchwytu({ x, y }: Uchwyt) {
  if (x !== 0 && y !== 0) return { szerokosc: KWADRAT.bok, wysokosc: KWADRAT.bok, rogi: KWADRAT.rogi };
  const { dlugosc, grubosc, rogi } = PASTYLKA;
  return x === 0 ? { szerokosc: dlugosc, wysokosc: grubosc, rogi } : { szerokosc: grubosc, wysokosc: dlugosc, rogi };
}

/** Cienka linia wokół każdego z elementów. Jedna ścieżka, bo przy setkach osobnych rysowanie trwałoby dłużej niż klatka. */
export function narysujObwodki(ctx: CanvasRenderingContext2D, obrysy: Obrys[], obszar: Obrys, uklad: Uklad, gestosc: number) {
  wPikselachPlotna(ctx, () => {
    for (const obrys of obrysy) {
      const odstep = (ODSTEP_OBWODKI - LINIA_OBWODKI / 2) * gestosc;
      const srodekLinii = doOkolicy(powieksz(obszarWUkladzie(uklad, obrys), odstep), obszar, uklad, gestosc);
      if (!pusty(srodekLinii)) dodajProstokat(ctx, srodekLinii);
    }
    pociagnij(ctx, KOLOR, LINIA_OBWODKI * gestosc);
  });
}

/** Bez wypełnienia, bo półprzezroczyste zasłaniałoby rysunek i zwalniało ruch. */
export function narysujRamkeWybierania(ctx: CanvasRenderingContext2D, ramka: Obrys, uklad: Uklad, gestosc: number) {
  wPikselachPlotna(ctx, () => {
    dodajProstokat(ctx, obszarWUkladzie(uklad, ramka));
    pociagnij(ctx, "#ffffff", (LINIA_RAMKI + 2 * BIEL) * gestosc);
    ctx.setLineDash(PRZERYWANA.map((piksele) => piksele * gestosc));
    pociagnij(ctx, KOLOR, LINIA_RAMKI * gestosc);
  });
}

/**
 * Prostokąt płótna przycięty tuż za tym, co widać, razem z rogami, bo płótno gubi dokładność wielkich liczb. Z dala od tego
 * jest pusty.
 */
function doOkolicy(prostokat: Obrys, obszar: Obrys, uklad: Uklad, gestosc: number): Obrys {
  return czescWspolna(prostokat, okolicaObszaru(obszar, uklad, gestosc));
}

function okolicaObszaru(obszar: Obrys, uklad: Uklad, gestosc: number): Obrys {
  return powieksz(obszarWUkladzie(uklad, obszar), 2 * ZASIEG_RAMKI * gestosc);
}

/** Zaczyna nową ścieżkę od razu w pikselach płótna, jak kropki tła. */
function wPikselachPlotna(ctx: CanvasRenderingContext2D, rysuj: () => void) {
  ctx.save();
  ctx.resetTransform();
  ctx.beginPath();
  rysuj();
  ctx.restore();
}

function dodajProstokat(ctx: CanvasRenderingContext2D, { x0, y0, x1, y1 }: Obrys) {
  ctx.rect(x0, y0, x1 - x0, y1 - y0);
}

function pociagnij(ctx: CanvasRenderingContext2D, kolor: string, grubosc: number) {
  ctx.strokeStyle = kolor;
  ctx.lineWidth = grubosc;
  ctx.stroke();
}
