/**
 * Gładka linia prowadzona przez punkty kreski: krzywa przez środki odcinków. Jedyna definicja jej kształtu,
 * z której korzysta rysowanie, trafianie i upraszczanie. Regułę opisuje też PROTOKOL.md serwera.
 */
import { pomiedzy, type Punkt } from "./geometria";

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
  return punkty.slice(1, -1).map((sterujacy, i) => ({
    od: i === 0 ? punkty[0] : naOdcinku(punkty[i], sterujacy, 0.5),
    sterujacy,
    cel: i + 2 === ostatni ? punkty[ostatni] : naOdcinku(sterujacy, punkty[i + 2], 0.5),
  }));
}

/** Kolejne punkty łuku po `od`. Łamana przez nie odchodzi od łuku, także grubością, najwyżej o `dokladnosc`. */
export function punktyLuku({ od, sterujacy, cel }: Luk, dokladnosc: number): PunktLinii[] {
  const wygiecie = Math.max(
    Math.hypot(od.x - 2 * sterujacy.x + cel.x, od.y - 2 * sterujacy.y + cel.y),
    Math.abs(od.promien - 2 * sterujacy.promien + cel.promien),
  );
  const ile = Math.max(1, Math.ceil(Math.sqrt(wygiecie / (4 * dokladnosc))));
  return Array.from({ length: ile }, (_, i) => {
    const czesc = (i + 1) / ile;
    return naOdcinku(naOdcinku(od, sterujacy, czesc), naOdcinku(sterujacy, cel, czesc), czesc);
  });
}

/** Cała krzywa zamieniona na łamaną o podanej dokładności. */
export function lamana(punkty: PunktLinii[], dokladnosc: number): PunktLinii[] {
  return [punkty[0], ...luki(punkty).flatMap((luk) => punktyLuku(luk, dokladnosc))];
}

export function naOdcinku(od: PunktLinii, cel: PunktLinii, czesc: number): PunktLinii {
  return {
    x: pomiedzy(od.x, cel.x, czesc),
    y: pomiedzy(od.y, cel.y, czesc),
    promien: pomiedzy(od.promien, cel.promien, czesc),
  };
}
