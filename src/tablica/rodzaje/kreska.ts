/** Kreska: gładka linia wzdłuż punktów, z naciskiem pena albo o stałej grubości. Pola opisuje PROTOKOL.md serwera. */
import { czescWspolna, najblizszaCzesc, odleglosc, otoczenie, pomiedzy, type Punkt } from "../geometria";
import { narysujZKryciem } from "../krycie";
import { luki, naOdcinku, podzielNaOdcinki, type PunktLinii } from "../krzywa";
import { wypelnijLinie } from "../wypelnienie";
import type { Rodzaj } from "./rodzaj";

const NAJWIEKSZY_NACISK = 1000;
const NAJCIENSZA_CZESC = 0.35; // najlżejszy dotyk pena zostawia linię o tej części pełnej grubości
const DOKLADNOSC_TRAFIANIA = 1;

export interface Styl {
  kolor: string;
  grubosc: number;
  krycie: number;
}

export interface Kreska extends Styl {
  id: string;
  rodzaj: "kreska";
  x: number;
  y: number;
  przesuniecia: Przesuniecie[];
}

type Przesuniecie = [dx: number, dy: number] | [dx: number, dy: number, nacisk: number];

/** Nacisk od 0 do 1000 ma tylko pen. */
export interface PunktKreski extends Punkt {
  nacisk?: number;
}

/**
 * Punkt początkowy nie ma w protokole miejsca na nacisk, więc kreska pena zaczyna się zerowym przesunięciem,
 * które go niesie.
 */
export function kreskaZPunktow(id: string, { kolor, grubosc, krycie }: Styl, punkty: PunktKreski[]): Kreska {
  const [poczatek] = punkty;
  const przesuniecia: Przesuniecie[] = [];
  if (poczatek.nacisk !== undefined) przesuniecia.push([0, 0, poczatek.nacisk]);
  for (let i = 1; i < punkty.length; i++) {
    const { x, y, nacisk } = punkty[i];
    const dx = x - punkty[i - 1].x;
    const dy = y - punkty[i - 1].y;
    przesuniecia.push(nacisk === undefined ? [dx, dy] : [dx, dy, nacisk]);
  }
  return { id, rodzaj: "kreska", x: poczatek.x, y: poczatek.y, przesuniecia, kolor, grubosc, krycie };
}

/** Odwrotność `kreskaZPunktow`: zerowe przesunięcie na początku nie jest osobnym punktem. */
export function punktyKreski({ x, y, przesuniecia }: Pick<Kreska, "x" | "y" | "przesuniecia">): PunktKreski[] {
  const [dx, dy, nacisk] = przesuniecia[0] ?? [];
  const punkty: PunktKreski[] = [{ x, y, nacisk }];
  const niesieNacisk = dx === 0 && dy === 0 && nacisk !== undefined;
  for (const [dx, dy, nacisk] of niesieNacisk ? przesuniecia.slice(1) : przesuniecia) {
    x += dx;
    y += dy;
    punkty.push({ x, y, nacisk });
  }
  return punkty;
}

/** Połowa grubości linii w punkcie o podanym nacisku. */
export function promienLinii(grubosc: number, nacisk = NAJWIEKSZY_NACISK): number {
  return (grubosc / 2) * pomiedzy(NAJCIENSZA_CZESC, 1, nacisk / NAJWIEKSZY_NACISK);
}

function liniaKreski(element: Kreska): PunktLinii[] {
  return punktyKreski(element).map(({ x, y, nacisk }) => ({ x, y, promien: promienLinii(element.grubosc, nacisk) }));
}

/**
 * Punkty z końca rysowanej kreski, przy których jej wygląd zmieni się po dopisaniu następnych. Ostatni łuk zaczyna się
 * między trzecim i drugim punktem od końca, a następny punkt zmienia miejsce, w którym ten łuk się kończy.
 */
export function zmiennaKoncowka(punkty: PunktKreski[]): PunktKreski[] {
  return punkty.slice(-3);
}

export const kreska: Rodzaj<Kreska> = {
  narysuj(ctx, element, obszar) {
    const maNacisk = element.przesuniecia.some(([, , nacisk]) => nacisk !== undefined);
    // Linii bez długości stroke() nie rysuje.
    const kropka = element.przesuniecia.every(([dx, dy]) => dx === 0 && dy === 0);
    const widoczny = czescWspolna(kreska.obrys(element), obszar);
    narysujZKryciem(ctx, element.krycie, widoczny, (ctx) => {
      if (maNacisk || kropka) wypelnijLinie(ctx, liniaKreski(element), element.kolor, obszar);
      else pociagnijLinie(ctx, element);
    });
  },

  obrys({ x, y, przesuniecia, grubosc }) {
    const obrys = { x0: x, y0: y, x1: x, y1: y };
    for (const [dx, dy] of przesuniecia) {
      x += dx;
      y += dy;
      obrys.x0 = Math.min(obrys.x0, x);
      obrys.y0 = Math.min(obrys.y0, y);
      obrys.x1 = Math.max(obrys.x1, x);
      obrys.y1 = Math.max(obrys.y1, y);
    }
    const polowa = Math.ceil(grubosc / 2);
    return { x0: obrys.x0 - polowa, y0: obrys.y0 - polowa, x1: obrys.x1 + polowa, y1: obrys.y1 + polowa };
  },

  trafiony(element, punkt, promien) {
    const odcinki = podzielNaOdcinki(luki(liniaKreski(element)), DOKLADNOSC_TRAFIANIA, otoczenie(punkt, promien));
    return odcinki.some(({ od, cel }) => {
      const najblizszy = naOdcinku(od, cel, najblizszaCzesc(punkt, od, cel));
      return odleglosc(punkt, najblizszy) <= promien + najblizszy.promien;
    });
  },

  przesun(element, dx, dy) {
    return { ...element, x: element.x + dx, y: element.y + dy };
  },
};

function pociagnijLinie(ctx: CanvasRenderingContext2D, element: Kreska) {
  ctx.strokeStyle = element.kolor;
  ctx.lineWidth = element.grubosc;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(element.x, element.y);
  for (const { sterujacy, cel } of luki(liniaKreski(element))) {
    ctx.quadraticCurveTo(sterujacy.x, sterujacy.y, cel.x, cel.y);
  }
  ctx.stroke();
}
