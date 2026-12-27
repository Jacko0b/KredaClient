/** Widok: który fragment tablicy widać na ekranie. Jedyne miejsce, które przelicza ekran na tablicę i odwrotnie. */
import type { Obrys, Punkt } from "./geometria";

const CZESCI_JEDNOSTKI = 10; // współrzędne tablicy są w dziesiątych częściach jednostki

/** Procenty, po których chodzą przyciski. Skrajne są zarazem granicami przybliżenia. */
const PROGI = [50, 75, 100, 125, 150, 200, 300, 400];

export interface Widok {
  /** Punkt tablicy w lewym górnym rogu ekranu. */
  x: number;
  y: number;
  /** 1 oznacza 100%: jednostka tablicy ma wtedy jeden piksel CSS. */
  przyblizenie: number;
}

/** Widok karty razem z przybliżeniem: to karta mówi o sobie innym i serwerowi. */
export type Ogladany = Obrys & Pick<Widok, "przyblizenie">;

/** Gdzie osoba zostawiła tablicę. Środek zamiast rogu, bo okno przy następnym wejściu może mieć inną wielkość. */
export interface ZostawionyWidok {
  /** Punkt tablicy na środku ekranu. */
  x: number;
  y: number;
  przyblizenie: number;
}

export function tenSamWidok(a: Widok, b: Widok): boolean {
  return a.x === b.x && a.y === b.y && a.przyblizenie === b.przyblizenie;
}

/** Zamienia długość w pikselach CSS na długość na tablicy. */
export function dlugoscNaTablicy({ przyblizenie }: Pick<Widok, "przyblizenie">, piksele: number): number {
  return (piksele * CZESCI_JEDNOSTKI) / przyblizenie;
}

/** Zamienia punkt ekranu, liczony od rogu płótna w pikselach CSS, na miejsce tablicy. */
export function miejsceNaTablicy(widok: Widok, { x, y }: Punkt): Punkt {
  return { x: widok.x + dlugoscNaTablicy(widok, x), y: widok.y + dlugoscNaTablicy(widok, y) };
}

/** To samo, ale o całkowitych współrzędnych, jakie mają elementy. */
export function punktNaTablicy(widok: Widok, naEkranie: Punkt): Punkt {
  const { x, y } = miejsceNaTablicy(widok, naEkranie);
  return { x: Math.round(x), y: Math.round(y) };
}

/** Przybliżenie w procentach, takie jak je widzi użytkownik. */
export function procent({ przyblizenie }: Widok): number {
  return Math.round(przyblizenie * 100);
}

/** Najbliższy próg powyżej (`kierunek` 1) albo poniżej (-1) podanego procentu. Na granicy zakresu nie ma żadnego. */
export function nastepnyProg(obecny: number, kierunek: 1 | -1): number | undefined {
  return kierunek === 1 ? PROGI.find((prog) => prog > obecny) : PROGI.filter((prog) => prog < obecny).pop();
}

function wZakresie(przyblizenie: number): number {
  return Math.min(PROGI[PROGI.length - 1] / 100, Math.max(PROGI[0] / 100, przyblizenie));
}

/** Widok, w którym podane miejsce tablicy leży pod podanym punktem ekranu. */
export function widokZMiejscem(miejsce: Punkt, naEkranie: Punkt, przyblizenie: number): Widok {
  return {
    x: miejsce.x - dlugoscNaTablicy({ przyblizenie }, naEkranie.x),
    y: miejsce.y - dlugoscNaTablicy({ przyblizenie }, naEkranie.y),
    przyblizenie,
  };
}

/** Widok ze środkiem obszaru na środku ekranu (w pikselach CSS), który pokazuje cały obszar, jeśli pozwala na to zakres. */
export function widokNaObszar({ x0, y0, x1, y1 }: Obrys, szerokosc: number, wysokosc: number): Widok {
  const calyObszar = Math.min((szerokosc * CZESCI_JEDNOSTKI) / (x1 - x0), (wysokosc * CZESCI_JEDNOSTKI) / (y1 - y0));
  const srodekObszaru = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  return widokZMiejscem(srodekObszaru, { x: szerokosc / 2, y: wysokosc / 2 }, wZakresie(calyObszar));
}

/**
 * Zmienia przybliżenie, nie wychodząc poza zakres. Miejsce tablicy pod punktem ekranu zostaje pod nim. Zwraca false,
 * gdy przybliżenie się nie zmieniło: widok zostaje wtedy nietknięty.
 */
export function przybliz(widok: Widok, przyblizenie: number, naEkranie: Punkt): boolean {
  const nowe = wZakresie(przyblizenie);
  if (nowe === widok.przyblizenie) return false;
  Object.assign(widok, widokZMiejscem(miejsceNaTablicy(widok, naEkranie), naEkranie, nowe));
  return true;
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
export type Uklad = Pick<DOMMatrix, "a" | "e" | "f">;

export function ukladWidoku(widok: Widok, gestosc: number): Uklad {
  const skala = skalaPlotna(widok, gestosc);
  // Całe piksele, żeby przesunięty obraz pasował co do piksela do tego, co dorysuje się obok.
  return { a: skala, e: Math.round(-widok.x * skala), f: Math.round(-widok.y * skala) };
}

/** Układ widoku, w którym współrzędne liczą się od podanego miejsca tablicy, więc blisko niego są małe nawet na jej końcu. */
export function ukladOdMiejsca(widok: Widok, gestosc: number, { x, y }: Punkt): Uklad {
  const { a, e, f } = ukladWidoku(widok, gestosc);
  return { a, e: x * a + e, f: y * a + f };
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

/** Miejsce tablicy w pikselach takiego płótna, bez zaokrąglania. */
export function punktWUkladzie({ a, e, f }: Uklad, { x, y }: Punkt): Punkt {
  return { x: x * a + e, y: y * a + f };
}

/** Od tego wywołania kod rysuje na płótnie we współrzędnych tablicy. */
export function ustawWidok(ctx: CanvasRenderingContext2D, widok: Widok, gestosc: number) {
  const { a, e, f } = ukladWidoku(widok, gestosc);
  ctx.setTransform(a, 0, 0, a, e, f);
}
