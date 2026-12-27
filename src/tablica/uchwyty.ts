/**
 * Uchwyty ramki zaznaczenia: które widać, gdzie stoją i który z nich łapie wskaźnik. Mały element dostaje ich mniej, żeby
 * go nie zasłaniały i dało się go nadal przesunąć.
 */
import { pomiedzy, powieksz, type Obrys, type Punkt } from "./geometria";
import type { KoniecLinii } from "./konceLinii";

/** Tyle pikseli ekranu od obrysu elementów leży zewnętrzny brzeg ramki. */
export const ODSTEP_RAMKI = 8;
export const LINIA_RAMKI = 2;

/** Krótszy bok ramki, w pikselach ekranu, nie ma uchwytów na obu końcach. */
const DLUGI_BOK = 44;
/** Od takiej długości bok ma też uchwyt w środku. */
const BOK_ZE_SRODKIEM = 88;
/** Co najmniej taka część promienia łapania sięga w głąb ramki, także najmniejszej. */
const NAJMNIEJ_W_GLAB = 0.4;

/** Krawędź, którą uchwyt ciągnie na danej osi: -1 to lewa albo górna, 1 prawa albo dolna, 0 żadna. */
type Krawedz = -1 | 0 | 1;

export interface Uchwyt {
  x: Krawedz;
  y: Krawedz;
}

/** Uchwyt ramki albo końca zaznaczonej linii. */
export type DowolnyUchwyt = Uchwyt | KoniecLinii;

const ROGI: Uchwyt[] = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }];
const LEWY_I_PRAWY: Uchwyt[] = [{ x: -1, y: 0 }, { x: 1, y: 0 }];
const GORNY_I_DOLNY: Uchwyt[] = [{ x: 0, y: -1 }, { x: 0, y: 1 }];
const PRAWY_DOLNY: Uchwyt[] = [{ x: 1, y: 1 }];

/**
 * Uchwyty ramki wokół `obrys`, najpierw rogi. `skalowana` to część obrysu, która zmienia rozmiar, a `piksel` to długość
 * piksela ekranu na tablicy.
 */
export function uchwytyRamki(obrys: Obrys, skalowana: Obrys, piksel: number): Uchwyt[] {
  const [skalujeX, skalujeY] = [skalowana.x1 > skalowana.x0, skalowana.y1 > skalowana.y0];
  if (!skalujeX && !skalujeY) return [];
  const ramka = powieksz(obrys, ODSTEP_RAMKI * piksel);
  const szerokosc = (ramka.x1 - ramka.x0) / piksel;
  const wysokosc = (ramka.y1 - ramka.y0) / piksel;
  const szeroka = skalujeX && szerokosc >= DLUGI_BOK;
  const wysoka = skalujeY && wysokosc >= DLUGI_BOK;
  if (szeroka && wysoka) {
    return [
      ...ROGI,
      ...(szerokosc >= BOK_ZE_SRODKIEM ? GORNY_I_DOLNY : []),
      ...(wysokosc >= BOK_ZE_SRODKIEM ? LEWY_I_PRAWY : []),
    ];
  }
  if (szeroka) return LEWY_I_PRAWY;
  return wysoka ? GORNY_I_DOLNY : PRAWY_DOLNY;
}

/** Prostokąt przez środek linii ramki. Na nim leżą środki uchwytów. `piksel` to piksel ekranu w jednostkach `obrys`. */
export function liniaRamki(obrys: Obrys, piksel: number): Obrys {
  return powieksz(obrys, (ODSTEP_RAMKI - LINIA_RAMKI / 2) * piksel);
}

export function srodekUchwytu({ x, y }: Uchwyt, linia: Obrys): Punkt {
  return { x: pomiedzy(linia.x0, linia.x1, (x + 1) / 2), y: pomiedzy(linia.y0, linia.y1, (y + 1) / 2) };
}

/** Czy punkt leży w polu uchwytu, które ma bok 2 × `promien`. Przy małej ramce pole wychodzi na zewnątrz. */
export function trafiaWUchwyt(punkt: Punkt, uchwyt: Uchwyt, linia: Obrys, promien: number): boolean {
  const srodek = srodekUchwytu(uchwyt, linia);
  return (
    siega(punkt.x - srodek.x, uchwyt.x, linia.x1 - linia.x0, promien) &&
    siega(punkt.y - srodek.y, uchwyt.y, linia.y1 - linia.y0, promien)
  );
}

function siega(odSrodka: number, krawedz: Krawedz, bok: number, promien: number): boolean {
  if (krawedz === 0) return Math.abs(odSrodka) <= promien;
  const wGlab = Math.min(promien, Math.max(NAJMNIEJ_W_GLAB * promien, bok / 2 - promien));
  const naZewnatrz = odSrodka * krawedz;
  return naZewnatrz >= -wGlab && naZewnatrz <= 2 * promien - wGlab;
}
