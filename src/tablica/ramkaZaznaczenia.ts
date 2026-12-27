/**
 * Wygląd zaznaczenia: ramka wokół całości, obwódki pojedynczych elementów i ramka wybierania. Wymiary są w pikselach ekranu,
 * więc wszystko wygląda tak samo przy każdym przybliżeniu.
 */
import { czescWspolna, powieksz, pusty, type Obrys } from "./geometria";
import { obszarWUkladzie, type Uklad } from "./widok";

/** Tyle pikseli od obrysu elementów leży zewnętrzny brzeg ramki. */
export const ODSTEP_RAMKI = 8;
const LINIA = 2;
const KOLOR = "#f76c00"; // $color-front
/** Po obu stronach linii, żeby było ją widać także na pomarańczowych i ciemnych kreskach. */
const BIEL = 1;
const ROGI = 4;
/** Tak daleko od obrysu elementów może sięgać to, co narysowano, razem z wygładzonym brzegiem. */
export const ZASIEG_RAMKI = ODSTEP_RAMKI + BIEL + 1;

const ODSTEP_OBWODKI = 3;
const LINIA_OBWODKI = 1;
/** Kreska i przerwa ramki wybierania. */
const PRZERYWANA = [6, 4];

/** `obszar` to część tablicy, którą widać po narysowaniu, a `gestosc` to piksele płótna na piksel ekranu. */
export function narysujRamke(ctx: CanvasRenderingContext2D, obrys: Obrys, obszar: Obrys, uklad: Uklad, gestosc: number) {
  const srodekLinii = wokol(obrys, ODSTEP_RAMKI - LINIA / 2, obszar, uklad, gestosc);
  if (pusty(srodekLinii)) return;
  const { x0, y0, x1, y1 } = srodekLinii;

  wPikselachPlotna(ctx, () => {
    ctx.roundRect(x0, y0, x1 - x0, y1 - y0, ROGI * gestosc);
    pociagnij(ctx, "#ffffff", (LINIA + 2 * BIEL) * gestosc);
    pociagnij(ctx, KOLOR, LINIA * gestosc);
  });
}

/** Cienka linia wokół każdego z elementów. Jedna ścieżka, bo przy setkach osobnych rysowanie trwałoby dłużej niż klatka. */
export function narysujObwodki(ctx: CanvasRenderingContext2D, obrysy: Obrys[], obszar: Obrys, uklad: Uklad, gestosc: number) {
  wPikselachPlotna(ctx, () => {
    for (const obrys of obrysy) {
      const srodekLinii = wokol(obrys, ODSTEP_OBWODKI - LINIA_OBWODKI / 2, obszar, uklad, gestosc);
      if (!pusty(srodekLinii)) dodajProstokat(ctx, srodekLinii);
    }
    pociagnij(ctx, KOLOR, LINIA_OBWODKI * gestosc);
  });
}

/** Bez wypełnienia, bo półprzezroczyste zasłaniałoby rysunek i zwalniało ruch. */
export function narysujRamkeWybierania(ctx: CanvasRenderingContext2D, ramka: Obrys, uklad: Uklad, gestosc: number) {
  wPikselachPlotna(ctx, () => {
    dodajProstokat(ctx, obszarWUkladzie(uklad, ramka));
    pociagnij(ctx, "#ffffff", (LINIA + 2 * BIEL) * gestosc);
    ctx.setLineDash(PRZERYWANA.map((piksele) => piksele * gestosc));
    pociagnij(ctx, KOLOR, LINIA * gestosc);
  });
}

/**
 * Prostokąt płótna w podanej odległości od obrysu. Płótno gubi dokładność wielkich liczb, więc kończy się on tuż za tym, co
 * widać, razem z rogami, a z dala od tego jest pusty.
 */
function wokol(obrys: Obrys, odstep: number, obszar: Obrys, uklad: Uklad, gestosc: number): Obrys {
  const okolica = powieksz(obszarWUkladzie(uklad, obszar), 2 * ZASIEG_RAMKI * gestosc);
  return czescWspolna(powieksz(obszarWUkladzie(uklad, obrys), odstep * gestosc), okolica);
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
