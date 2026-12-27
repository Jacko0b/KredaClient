/**
 * Zmiana rozmiaru zaznaczonych elementów uchwytem: z drogi wskaźnika liczy skalę i ustawia elementy tak, że przeciwległa
 * krawędź stoi w miejscu. Grubości linii nie skaluje, więc obrys elementu ma część skalowaną i sztywną.
 */
import type { Polozony } from "./elementy";
import { suma, type Obrys, type Odcinek, type Punkt } from "./geometria";
import { zaCelami } from "./przypiecia";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";
import type { Uchwyt } from "./uchwyty";

export interface ZmianaRozmiaru<KtoryUchwyt = Uchwyt> {
  uchwyt: KtoryUchwyt;
  /** Droga wskaźnika od naciśnięcia uchwytu. */
  droga: Odcinek;
  /** Ramka zachowuje proporcje, a linia biegnie w kierunku co 45 stopni. */
  rowno: boolean;
  /** Dłuższy bok części skalowanej ani linia nie zmaleje poniżej tej długości, a bez zachowania proporcji żaden bok. */
  najmniejszy: number;
  /** Z takiej odległości ciągnięty koniec linii przyciąga się do obrysu. */
  zasieg: number;
}

/** Prostokąt wokół tego, co w elementach zmienia rozmiar. Prosta pozioma linia ma w nim zerową wysokość. */
export function czescSkalowana(elementy: Polozony[]): Obrys {
  return elementy.map(({ element, obrys }) => {
    const { x0: x, y0: y } = obrys;
    const sztywna = obrysPo(element, 0, 0, { x, y });
    return {
      x0: obrys.x0 + x - sztywna.x0,
      y0: obrys.y0 + y - sztywna.y0,
      x1: obrys.x1 + x - sztywna.x1,
      y1: obrys.y1 + y - sztywna.y1,
    };
  }).reduce(suma);
}

/**
 * Podane elementy w nowym rozmiarze, ze strzałkami na obrysach przeskalowanych celów. Zawsze liczy od ich stanu z chwili
 * naciśnięcia, więc błędy się nie sumują.
 */
export function przeskaluj(elementy: Polozony[], zmiana: ZmianaRozmiaru): Polozony[] {
  if (elementy.length === 0) return [];
  const przed = elementy.map(({ obrys }) => obrys).reduce(suma);
  const skala = skalaZmiany(czescSkalowana(elementy), {
    ...zmiana,
    rowno: zmiana.rowno || elementy.some(({ element }) => rodzajElementu(element).trzymaProporcje),
  });
  const skalowane = elementy.map(({ element }) =>
    rodzajElementu(element).skaluj(element, skala.x, skala.y, { x: przed.x0, y: przed.y0 }),
  );
  const po = skalowane.map((element) => rodzajElementu(element).obrys(element)).reduce(suma);
  const dx = powrot(zmiana.uchwyt.x, przed.x0, przed.x1, po.x0, po.x1);
  const dy = powrot(zmiana.uchwyt.y, przed.y0, przed.y1, po.y0, po.y1);
  const gotowe = skalowane.map((skalowany, i) => {
    const element = rodzajElementu(skalowany).przesun(skalowany, dx, dy);
    return { element, obrys: rodzajElementu(element).obrys(element), kolejnosc: elementy[i].kolejnosc };
  });
  return zaCelami(gotowe, gotowe.map(({ element }) => element));
}

function obrysPo(element: ElementTablicy, skalaX: number, skalaY: number, wzgledem: Punkt): Obrys {
  const rodzaj = rodzajElementu(element);
  return rodzaj.obrys(rodzaj.skaluj(element, skalaX, skalaY, wzgledem));
}

/** Droga, po której krawędź przeciwległa do ciągniętej wraca na miejsce, a gdy żadnej nie ciągnę, wraca na nie środek. */
function powrot(ciagnieta: Uchwyt["x"], przed0: number, przed1: number, po0: number, po1: number): number {
  if (ciagnieta === 1) return przed0 - po0;
  if (ciagnieta === -1) return przed1 - po1;
  return Math.round((przed0 + przed1 - po0 - po1) / 2);
}

function skalaZmiany(skalowana: Obrys, { uchwyt, droga, rowno, najmniejszy }: ZmianaRozmiaru): Punkt {
  const szerokosc = skalowana.x1 - skalowana.x0;
  const wysokosc = skalowana.y1 - skalowana.y0;
  if (!rowno) {
    return {
      x: ograniczona(droga.dx * uchwyt.x, szerokosc, szerokosc, najmniejszy),
      y: ograniczona(droga.dy * uchwyt.y, wysokosc, wysokosc, najmniejszy),
    };
  }
  // Od przeciwległego rogu albo krawędzi do uchwytu. Liczy się rzut drogi, więc prawie płaska kreska nie wystrzeli.
  const [bokX, bokY] = [szerokosc * uchwyt.x, wysokosc * uchwyt.y];
  const przekatna = Math.hypot(bokX, bokY);
  const rzut = przekatna === 0 ? 0 : (droga.dx * bokX + droga.dy * bokY) / przekatna;
  const skala = ograniczona(rzut, przekatna, Math.max(szerokosc, wysokosc), najmniejszy);
  return { x: skala, y: skala };
}

/** Skala, która wydłuża `dlugosc` o `przyrost`, ale nie zmniejsza boku poniżej najmniejszego ani, gdy już jest mniejszy, wcale. */
function ograniczona(przyrost: number, dlugosc: number, bok: number, najmniejszy: number): number {
  if (dlugosc === 0) return 1;
  return Math.max(1 + przyrost / dlugosc, Math.min(1, najmniejszy / bok));
}
