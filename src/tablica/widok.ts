/** Widok: który fragment tablicy widać na ekranie. Jedyne miejsce, które przelicza ekran na tablicę i odwrotnie. */
import type { Obrys, Punkt } from "./geometria";

const CZESCI_JEDNOSTKI = 10; // współrzędne tablicy są w dziesiątych częściach jednostki

export interface Widok {
  /** Punkt tablicy w lewym górnym rogu ekranu. */
  x: number;
  y: number;
  /** 1 oznacza 100%: jednostka tablicy ma wtedy jeden piksel CSS. */
  przyblizenie: number;
}

/** Zamienia długość w pikselach CSS na długość na tablicy. */
export function dlugoscNaTablicy(widok: Widok, piksele: number): number {
  return (piksele * CZESCI_JEDNOSTKI) / widok.przyblizenie;
}

/** Zamienia punkt ekranu, liczony od rogu płótna w pikselach CSS, na punkt tablicy o całkowitych współrzędnych. */
export function punktNaTablicy(widok: Widok, { x, y }: Punkt): Punkt {
  return {
    x: Math.round(widok.x + dlugoscNaTablicy(widok, x)),
    y: Math.round(widok.y + dlugoscNaTablicy(widok, y)),
  };
}

/** Ile pikseli płótna przypada na dziesiątą część jednostki. Gęstość to piksele ekranu na piksel CSS. */
function skalaPlotna(widok: Widok, gestosc: number): number {
  return (gestosc * widok.przyblizenie) / CZESCI_JEDNOSTKI;
}

/** Zamienia prostokąt w pikselach płótna na obszar tablicy. */
export function obszarNaTablicy(widok: Widok, gestosc: number, { x0, y0, x1, y1 }: Obrys): Obrys {
  const skala = skalaPlotna(widok, gestosc);
  return { x0: widok.x + x0 / skala, y0: widok.y + y0 / skala, x1: widok.x + x1 / skala, y1: widok.y + y1 / skala };
}

/** Najmniejszy prostokąt z całych pikseli płótna, który zakrywa obszar tablicy. */
export function obszarNaEkranie(widok: Widok, gestosc: number, { x0, y0, x1, y1 }: Obrys): Obrys {
  const skala = skalaPlotna(widok, gestosc);
  return {
    x0: Math.floor((x0 - widok.x) * skala),
    y0: Math.floor((y0 - widok.y) * skala),
    x1: Math.ceil((x1 - widok.x) * skala),
    y1: Math.ceil((y1 - widok.y) * skala),
  };
}

/** Od tego wywołania kod rysuje na płótnie we współrzędnych tablicy. */
export function ustawWidok(ctx: CanvasRenderingContext2D, widok: Widok, gestosc: number) {
  const skala = skalaPlotna(widok, gestosc);
  ctx.setTransform(skala, 0, 0, skala, -widok.x * skala, -widok.y * skala);
}
