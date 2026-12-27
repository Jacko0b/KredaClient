/** Punkty, prostokąty i odległości na tablicy. Wszystkie współrzędne są w dziesiątych częściach jednostki. */

export interface Punkt {
  x: number;
  y: number;
}

/** Najmniejszy prostokąt, w którym mieści się element. */
export interface Obrys {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Droga na tablicy: o ile w prawo i o ile w dół. */
export interface Odcinek {
  dx: number;
  dy: number;
}

export const WSZYSTKO: Obrys = { x0: -Infinity, y0: -Infinity, x1: Infinity, y1: Infinity };

export function nachodza(a: Obrys, b: Obrys): boolean {
  return a.x0 <= b.x1 && b.x0 <= a.x1 && a.y0 <= b.y1 && b.y0 <= a.y1;
}

/** Czy `wewnetrzny` leży w całości w `zewnetrzny`. */
export function zawiera(zewnetrzny: Obrys, wewnetrzny: Obrys): boolean {
  return (
    zewnetrzny.x0 <= wewnetrzny.x0 && zewnetrzny.y0 <= wewnetrzny.y0 &&
    zewnetrzny.x1 >= wewnetrzny.x1 && zewnetrzny.y1 >= wewnetrzny.y1
  );
}

export function tenSamObrys(a: Obrys, b: Obrys): boolean {
  return a.x0 === b.x0 && a.y0 === b.y0 && a.x1 === b.x1 && a.y1 === b.y1;
}

/** Najmniejszy prostokąt, który zawiera oba. */
export function suma(a: Obrys, b: Obrys): Obrys {
  return { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) };
}

/** Prostokąt, który należy do obu. Gdy na siebie nie zachodzą, ma ujemną szerokość lub wysokość. */
export function czescWspolna(a: Obrys, b: Obrys): Obrys {
  return { x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) };
}

export function pusty({ x0, y0, x1, y1 }: Obrys): boolean {
  return x0 > x1 || y0 > y1;
}

/** Prostokąt większy o podaną odległość z każdej strony. */
export function powieksz({ x0, y0, x1, y1 }: Obrys, odleglosc: number): Obrys {
  return { x0: x0 - odleglosc, y0: y0 - odleglosc, x1: x1 + odleglosc, y1: y1 + odleglosc };
}

export function przesunObrys({ x0, y0, x1, y1 }: Obrys, { dx, dy }: Odcinek): Obrys {
  return { x0: x0 + dx, y0: y0 + dy, x1: x1 + dx, y1: y1 + dy };
}

/** Prostokąt o podanych przeciwległych rogach. */
export function prostokat(a: Punkt, b: Punkt): Obrys {
  return { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) };
}

/** Kwadrat o środku w punkcie, sięgający od niego na podaną odległość w każdą stronę. */
export function otoczenie({ x, y }: Punkt, odleglosc: number): Obrys {
  return { x0: x - odleglosc, y0: y - odleglosc, x1: x + odleglosc, y1: y + odleglosc };
}

/** Jaką część drogi z `od` do `cel` (0–1) trzeba przejść, żeby być najbliżej punktu. */
export function najblizszaCzesc(punkt: Punkt, od: Punkt, cel: Punkt): number {
  const dx = cel.x - od.x;
  const dy = cel.y - od.y;
  const kwadratDlugosci = dx * dx + dy * dy;
  if (kwadratDlugosci === 0) return 0;
  const czesc = ((punkt.x - od.x) * dx + (punkt.y - od.y) * dy) / kwadratDlugosci;
  return Math.min(1, Math.max(0, czesc));
}

/** Wartość w podanej części drogi (0–1) między dwiema liczbami. */
export function pomiedzy(od: number, cel: number, czesc: number): number {
  return od + (cel - od) * czesc;
}

export function punktPomiedzy(od: Punkt, cel: Punkt, czesc: number): Punkt {
  return { x: pomiedzy(od.x, cel.x, czesc), y: pomiedzy(od.y, cel.y, czesc) };
}

/** Punkt po zmianie skali względem miejsca, które się nie rusza, zaokrąglony, bo elementy mają całkowite współrzędne. */
export function przeskalowany({ x, y }: Punkt, skalaX: number, skalaY: number, wzgledem: Punkt): Punkt {
  return {
    x: wzgledem.x + Math.round((x - wzgledem.x) * skalaX),
    y: wzgledem.y + Math.round((y - wzgledem.y) * skalaY),
  };
}

export function odleglosc(a: Punkt, b: Punkt): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function odlegloscOdOdcinka(punkt: Punkt, od: Punkt, cel: Punkt): number {
  return odleglosc(punkt, punktPomiedzy(od, cel, najblizszaCzesc(punkt, od, cel)));
}

/** Prostokąt, którego lewy górny róg leży w `x` i `y`. */
export interface Wymiary extends Punkt {
  szerokosc: number;
  wysokosc: number;
}

/**
 * Punkt w podanej części szerokości i wysokości prostokąta (0–1). Serwer zaokrągla tak samo, więc przypięty koniec strzałki
 * trafia u wszystkich w to samo miejsce.
 */
export function punktWProstokacie({ x, y, szerokosc, wysokosc }: Wymiary, czesc: Punkt): Punkt {
  return { x: x + Math.round(czesc.x * szerokosc), y: y + Math.round(czesc.y * wysokosc) };
}

/** Odwrotność `punktWProstokacie`, bez zaokrąglania. Płaski prostokąt daje na zerowym boku zero. */
export function czescProstokata({ x, y, szerokosc, wysokosc }: Wymiary, punkt: Punkt): Punkt {
  const czesc = (droga: number, bok: number) => (bok === 0 ? 0 : Math.min(1, Math.max(0, droga / bok)));
  return { x: czesc(punkt.x - x, szerokosc), y: czesc(punkt.y - y, wysokosc) };
}

/** Rzut punktu na najbliższy z ośmiu kierunków, co 45 stopni, od miejsca `od`. Od całkowitych miejsc jest całkowity. */
export function wyprostowany(od: Punkt, punkt: Punkt): Punkt {
  const [dx, dy] = [punkt.x - od.x, punkt.y - od.y];
  const kat = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI) / 4;
  // Składowe kierunku to -1, 0 albo 1, więc skos ma obie drogi dokładnie równe.
  const [kierunekX, kierunekY] = [Math.round(Math.cos(kat)), Math.round(Math.sin(kat))];
  const droga = Math.round((dx * kierunekX + dy * kierunekY) / (kierunekX ** 2 + kierunekY ** 2));
  return { x: od.x + droga * kierunekX, y: od.y + droga * kierunekY };
}

export function srodek({ x0, y0, x1, y1 }: Obrys): Punkt {
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}
