/** Kreska: gładka linia wzdłuż punktów, z naciskiem pena albo o stałej grubości. Pola opisuje PROTOKOL.md serwera. */
import { czescWspolna, najblizszaCzesc, odleglosc, otoczenie, pomiedzy, type Obrys, type Punkt } from "../geometria";
import { narysujZKryciem } from "../krycie";
import { luk, luki, naOdcinku, podzielNaOdcinki, type Luk, type PunktLinii } from "../krzywa";
import type { Rodzaj } from "./rodzaj";

const NAJWIEKSZY_NACISK = 1000;
const NAJCIENSZA_CZESC = 0.35; // najlżejszy dotyk pena zostawia linię o tej części pełnej grubości
// Odcinków w jednym fill(). Jego czas rośnie dużo szybciej niż ich liczba.
const PORCJA = 10;
// W pikselach płótna. Linia z odcinków przy 0,25 leży już prawie na krzywej, ale w powiększeniu widać na grubej linii kanty.
const DOKLADNOSC_RYSOWANIA = 0.05;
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
  for (let i = 1; i < punkty.length; i++) przesuniecia.push(przesuniecie(punkty[i - 1], punkty[i]));
  return { id, rodzaj: "kreska", x: poczatek.x, y: poczatek.y, przesuniecia, kolor, grubosc, krycie };
}

export function przesuniecie(od: Punkt, { x, y, nacisk }: PunktKreski): Przesuniecie {
  return nacisk === undefined ? [x - od.x, y - od.y] : [x - od.x, y - od.y, nacisk];
}

/** Odwrotność `kreskaZPunktow`: zerowe przesunięcie na początku nie jest osobnym punktem. */
export function punktyKreski({ x, y, przesuniecia }: Pick<Kreska, "x" | "y" | "przesuniecia">): PunktKreski[] {
  const punkty: PunktKreski[] = [{ x, y, nacisk: przesuniecia[0]?.[2] }];
  for (const [dx, dy, nacisk] of niesieNacisk(przesuniecia) ? przesuniecia.slice(1) : przesuniecia) {
    x += dx;
    y += dy;
    punkty.push({ x, y, nacisk });
  }
  return punkty;
}

/** Czy pierwsze przesunięcie podaje tylko nacisk punktu początkowego. */
function niesieNacisk([pierwsze]: Przesuniecie[]): boolean {
  return pierwsze !== undefined && pierwsze[0] === 0 && pierwsze[1] === 0 && pierwsze[2] !== undefined;
}

/** Połowa grubości linii w punkcie o podanym nacisku. */
export function promienLinii(grubosc: number, nacisk = NAJWIEKSZY_NACISK): number {
  return (grubosc / 2) * pomiedzy(NAJCIENSZA_CZESC, 1, nacisk / NAJWIEKSZY_NACISK);
}

function liniaKreski(element: Kreska): PunktLinii[] {
  return punktyKreski(element).map(({ x, y, nacisk }) => ({ x, y, promien: promienLinii(element.grubosc, nacisk) }));
}

/**
 * Łuki kreski, które sięgają obszaru. Dla pozostałych nie tworzy żadnych obiektów, bo rysowana kreska ma tysiące punktów,
 * a w każdej klatce odświeża się tylko mały fragment.
 */
function lukiWObszarze(element: Kreska, obszar: Obrys): Luk[] {
  const { przesuniecia, grubosc } = element;
  const pierwsze = niesieNacisk(przesuniecia) ? 1 : 0;
  const ostatnie = przesuniecia.length - 1;
  if (ostatnie <= pierwsze) return luki(liniaKreski(element)); // najwyżej dwa punkty

  const polowa = grubosc / 2;
  const widoczne: Luk[] = [];
  // Trzy kolejne punkty: poprzedni (0), sterujący (1) i następny (2).
  let { x: x0, y: y0 } = element;
  let x1 = x0 + przesuniecia[pierwsze][0];
  let y1 = y0 + przesuniecia[pierwsze][1];
  for (let i = pierwsze + 1; i <= ostatnie; i++) {
    const x2 = x1 + przesuniecia[i][0];
    const y2 = y1 + przesuniecia[i][1];
    const siega =
      Math.max(x0, x1, x2) + polowa >= obszar.x0 &&
      Math.min(x0, x1, x2) - polowa <= obszar.x1 &&
      Math.max(y0, y1, y2) + polowa >= obszar.y0 &&
      Math.min(y0, y1, y2) - polowa <= obszar.y1;
    if (siega) {
      const promien = (numer: number) => promienLinii(grubosc, przesuniecia[numer][2]);
      const poprzedni = { x: x0, y: y0, promien: promien(Math.max(i - 2, 0)) };
      const sterujacy = { x: x1, y: y1, promien: promien(i - 1) };
      const nastepny = { x: x2, y: y2, promien: promien(i) };
      widoczne.push(luk(poprzedni, sterujacy, nastepny, i === pierwsze + 1, i === ostatnie));
    }
    [x0, y0, x1, y1] = [x1, y1, x2, y2];
  }
  return widoczne;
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
    const narysujLinie = maNacisk || kropka ? wypelnijLinie : pociagnijLinie;
    const widoczny = czescWspolna(kreska.obrys(element), obszar);
    narysujZKryciem(ctx, element.krycie, widoczny, (ctx) => narysujLinie(ctx, element, obszar));
  },

  obrys({ x, y, przesuniecia, grubosc }) {
    // Zmienne zamiast pól obiektu i odczyt po numerze: przy tysiącach punktów na ruch widać różnicę w czasie klatki.
    let [x0, y0, x1, y1] = [x, y, x, y];
    for (const krok of przesuniecia) {
      x += krok[0];
      y += krok[1];
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
    const polowa = Math.ceil(grubosc / 2);
    return { x0: x0 - polowa, y0: y0 - polowa, x1: x1 + polowa, y1: y1 + polowa };
  },

  trafiony(element, punkt, promien) {
    const obszar = otoczenie(punkt, promien);
    const odcinki = podzielNaOdcinki(lukiWObszarze(element, obszar), DOKLADNOSC_TRAFIANIA, obszar);
    return odcinki.some(({ od, cel }) => {
      const najblizszy = naOdcinku(od, cel, najblizszaCzesc(punkt, od, cel));
      return odleglosc(punkt, najblizszy) <= promien + najblizszy.promien;
    });
  },

  przesun(element, dx, dy) {
    return { ...element, x: element.x + dx, y: element.y + dy };
  },

  skaluj(element, skalaX, skalaY, wzgledem) {
    // Zaokrągla miejsca punktów, a nie przesunięcia, bo błędy przesunięć sumowałyby się wzdłuż kreski.
    const punkty = punktyKreski(element).map(({ x, y, nacisk }) => ({
      x: wzgledem.x + Math.round((x - wzgledem.x) * skalaX),
      y: wzgledem.y + Math.round((y - wzgledem.y) * skalaY),
      nacisk,
    }));
    return kreskaZPunktow(element.id, element, punkty);
  },
};

function pociagnijLinie(ctx: CanvasRenderingContext2D, element: Kreska, obszar: Obrys) {
  ctx.strokeStyle = element.kolor;
  ctx.lineWidth = element.grubosc;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  let koniec: Punkt | undefined;
  for (const { od, sterujacy, cel } of lukiWObszarze(element, obszar)) {
    const dalszyCiag = od.x === koniec?.x && od.y === koniec.y;
    if (!dalszyCiag) ctx.moveTo(od.x, od.y); // łuki pomiędzy leżą poza obszarem
    ctx.quadraticCurveTo(sterujacy.x, sterujacy.y, cel.x, cel.y);
    koniec = cel;
  }
  ctx.stroke();
}

/**
 * Linia o zmiennej grubości albo kropka: czworokąt wzdłuż każdego odcinka i koło na jego końcu. Koło na początku ma tylko
 * pierwszy, bo przed innymi leży albo koło poprzedniego, albo część linii spoza obszaru. Wszystko obiega się w tę samą
 * stronę, więc tam, gdzie części na siebie zachodzą, nie ma dziur.
 */
function wypelnijLinie(ctx: CanvasRenderingContext2D, element: Kreska, obszar: Obrys) {
  const skala = ctx.getTransform().a;
  const odcinki = podzielNaOdcinki(lukiWObszarze(element, obszar), DOKLADNOSC_RYSOWANIA / skala, obszar);
  ctx.fillStyle = element.kolor;
  for (let i = 0; i < odcinki.length; i += PORCJA) {
    ctx.beginPath();
    if (i === 0) dodajKolo(ctx, odcinki[0].od);
    for (const { od, cel } of odcinki.slice(i, i + PORCJA)) {
      dodajKolo(ctx, cel);
      dodajOdcinek(ctx, od, cel);
    }
    ctx.fill();
  }
}

function dodajKolo(ctx: CanvasRenderingContext2D, { x, y, promien }: PunktLinii) {
  ctx.moveTo(x + promien, y);
  ctx.arc(x, y, promien, 0, 2 * Math.PI);
}

function dodajOdcinek(ctx: CanvasRenderingContext2D, od: PunktLinii, cel: PunktLinii) {
  const dlugosc = odleglosc(od, cel);
  if (dlugosc === 0) return;
  // Wektor długości 1, prostopadły do odcinka.
  const px = (cel.y - od.y) / dlugosc;
  const py = -(cel.x - od.x) / dlugosc;
  ctx.moveTo(od.x + px * od.promien, od.y + py * od.promien);
  ctx.lineTo(cel.x + px * cel.promien, cel.y + py * cel.promien);
  ctx.lineTo(cel.x - px * cel.promien, cel.y - py * cel.promien);
  ctx.lineTo(od.x - px * od.promien, od.y - py * od.promien);
  ctx.closePath();
}
