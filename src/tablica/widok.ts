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
  const { a, e, f } = ukladWidoku(widok, gestosc);
  return { x0: (x0 - e) / a, y0: (y0 - f) / a, x1: (x1 - e) / a, y1: (y1 - f) / a };
}

/** Przeliczenie tablicy na piksele płótna w postaci, którą przyjmuje i oddaje płótno: skala `a` i przesunięcie `e`, `f`. */
type Uklad = Pick<DOMMatrix, "a" | "e" | "f">;

function ukladWidoku(widok: Widok, gestosc: number): Uklad {
  const skala = skalaPlotna(widok, gestosc);
  // Całe piksele, żeby przesunięty obraz pasował co do piksela do tego, co dorysuje się obok.
  return { a: skala, e: Math.round(-widok.x * skala), f: Math.round(-widok.y * skala) };
}

/** O ile pikseli płótna trzeba przesunąć obraz narysowany dla widoku `z`, żeby pasował do widoku `na`. */
export function przesuniecieObrazu(z: Widok, na: Widok, gestosc: number): { dx: number; dy: number } {
  const stary = ukladWidoku(z, gestosc);
  const nowy = ukladWidoku(na, gestosc);
  return { dx: nowy.e - stary.e, dy: nowy.f - stary.f };
}

/** Najmniejszy prostokąt z całych pikseli płótna, który zakrywa obszar tablicy. */
export function obszarNaEkranie(widok: Widok, gestosc: number, obszar: Obrys): Obrys {
  return obszarWUkladzie(ukladWidoku(widok, gestosc), obszar);
}

/** To samo dla płótna, na którym widok jest już ustawiony. */
export function obszarWUkladzie({ a, e, f }: Uklad, { x0, y0, x1, y1 }: Obrys): Obrys {
  return {
    x0: Math.floor(x0 * a + e),
    y0: Math.floor(y0 * a + f),
    x1: Math.ceil(x1 * a + e),
    y1: Math.ceil(y1 * a + f),
  };
}

/** Od tego wywołania kod rysuje na płótnie we współrzędnych tablicy. */
export function ustawWidok(ctx: CanvasRenderingContext2D, widok: Widok, gestosc: number) {
  const { a, e, f } = ukladWidoku(widok, gestosc);
  ctx.setTransform(a, 0, 0, a, e, f);
}
