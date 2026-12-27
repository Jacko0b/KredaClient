/**
 * Gładka linia prowadzona przez punkty kreski: krzywa przez środki odcinków. Jedyna definicja jej kształtu,
 * z której korzysta rysowanie, trafianie i upraszczanie. Regułę opisuje też PROTOKOL.md serwera.
 */
import { nachodza, pomiedzy, WSZYSTKO, type Obrys, type Punkt } from "./geometria";

// Od tylu odcinków łuki nie dzielą się dalej, więc ostatni podział daje ich najwyżej dwa razy tyle. Własna długa kreska jest
// wtedy podzielona do ułamka piksela, a cudza może mieć tysiące ogromnych łuków przechodzących przez ekran.
const WYSTARCZY_ODCINKOW = 10_000;

/** `promien` to połowa grubości linii w tym punkcie. */
export interface PunktLinii extends Punkt {
  promien: number;
}

/** Krzywa kwadratowa od `od` do `cel`. Punkt sterujący przyciąga ją, ale zwykle na nim nie leży. */
export interface Luk {
  od: PunktLinii;
  sterujacy: PunktLinii;
  cel: PunktLinii;
}

/**
 * Każdy punkt poza pierwszym i ostatnim steruje jednym łukiem, a łuki stykają się w środkach odcinków, więc linia nie ma
 * załamań i nie wychodzi poza prostokąt punktów. Dwa punkty dają prostą, a jeden łuk bez długości.
 */
export function luki(punkty: PunktLinii[]): Luk[] {
  const ostatni = punkty.length - 1;
  if (ostatni < 2) return [{ od: punkty[0], sterujacy: naOdcinku(punkty[0], punkty[ostatni], 0.5), cel: punkty[ostatni] }];
  return punkty.slice(1, -1).map((sterujacy, i) => luk(punkty[i], sterujacy, punkty[i + 2], i === 0, i + 2 === ostatni));
}

/** Łuk, którym steruje środkowy z trzech kolejnych punktów. Pierwszy i ostatni łuk linii sięgają jej końców. */
export function luk(
  poprzedni: PunktLinii,
  sterujacy: PunktLinii,
  nastepny: PunktLinii,
  pierwszy: boolean,
  ostatni: boolean,
): Luk {
  return {
    od: pierwszy ? poprzedni : naOdcinku(poprzedni, sterujacy, 0.5),
    sterujacy,
    cel: ostatni ? nastepny : naOdcinku(sterujacy, nastepny, 0.5),
  };
}

/**
 * Dzieli łuki na części tak proste, że odcinek od `od` do `cel` odchodzi od części, także grubością, najwyżej
 * o `dokladnosc`. Pomija części, których linia nie sięga `obszar`, więc praca zależy od tego, co w nim leży, a nie od
 * długości łuków.
 */
export function podzielNaOdcinki(luki: Luk[], dokladnosc: number, obszar: Obrys = WSZYSTKO): Luk[] {
  const wObszarze = (luk: Luk) => nachodza(obrysLuku(luk), obszar);
  const zaKrzywy = (luk: Luk) => odejscieOdOdcinka(luk) > dokladnosc;

  let czesci = luki.filter(wObszarze);
  while (czesci.length < WYSTARCZY_ODCINKOW && czesci.some(zaKrzywy)) {
    czesci = czesci.flatMap((luk) => (zaKrzywy(luk) ? polowy(luk).filter(wObszarze) : [luk]));
  }
  return czesci;
}

/** Prostokąt trzech punktów powiększony o promień: linia wzdłuż łuku nigdzie poza niego nie wychodzi. */
function obrysLuku({ od, sterujacy, cel }: Luk): Obrys {
  const promien = Math.max(od.promien, sterujacy.promien, cel.promien);
  return {
    x0: Math.min(od.x, sterujacy.x, cel.x) - promien,
    y0: Math.min(od.y, sterujacy.y, cel.y) - promien,
    x1: Math.max(od.x, sterujacy.x, cel.x) + promien,
    y1: Math.max(od.y, sterujacy.y, cel.y) + promien,
  };
}

/** Połowa łuku odchodzi od swojego odcinka cztery razy mniej niż cały łuk. */
function odejscieOdOdcinka({ od, sterujacy, cel }: Luk): number {
  const polozenie = Math.hypot(od.x - 2 * sterujacy.x + cel.x, od.y - 2 * sterujacy.y + cel.y);
  const promien = Math.abs(od.promien - 2 * sterujacy.promien + cel.promien);
  return Math.max(polozenie, promien) / 4;
}

/** Dwie połowy łuku. Razem biegną dokładnie tak samo jak cały. */
export function polowy({ od, sterujacy, cel }: Luk): [Luk, Luk] {
  const przed = naOdcinku(od, sterujacy, 0.5);
  const po = naOdcinku(sterujacy, cel, 0.5);
  const srodek = naOdcinku(przed, po, 0.5);
  return [
    { od, sterujacy: przed, cel: srodek },
    { od: srodek, sterujacy: po, cel },
  ];
}

export function naOdcinku(od: PunktLinii, cel: PunktLinii, czesc: number): PunktLinii {
  return {
    x: pomiedzy(od.x, cel.x, czesc),
    y: pomiedzy(od.y, cel.y, czesc),
    promien: pomiedzy(od.promien, cel.promien, czesc),
  };
}
