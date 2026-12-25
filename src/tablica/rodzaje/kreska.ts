/** Kreska: linia przez kolejne punkty, z naciskiem pena albo o stałej grubości. Pola opisuje PROTOKOL.md serwera. */
import { czescWspolna, najblizszaCzesc, odleglosc, pomiedzy, punktPomiedzy, type Punkt } from "../geometria";
import { narysujZKryciem } from "../krycie";
import type { Rodzaj } from "./rodzaj";

const NAJWIEKSZY_NACISK = 1000;
const NAJCIENSZA_CZESC = 0.2; // najlżejszy dotyk pena zostawia linię o tej części pełnej grubości
// Punktów w jednym fill(). Jego czas rośnie dużo szybciej niż ich liczba, a porcje poza rysowanym obszarem nic nie kosztują.
const PORCJA = 10;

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

export function punktyKreski({ x, y, przesuniecia }: Kreska): PunktKreski[] {
  const punkty: PunktKreski[] = [{ x, y, nacisk: przesuniecia[0]?.[2] }];
  for (const [dx, dy, nacisk] of przesuniecia) {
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

export const kreska: Rodzaj<Kreska> = {
  narysuj(ctx, element, obszar) {
    const punkty = punktyKreski(element);
    const maNacisk = punkty.some(({ nacisk }) => nacisk !== undefined);
    const narysujLinie = maNacisk ? wypelnijLinie : pociagnijLinie;
    const widoczny = czescWspolna(kreska.obrys(element), obszar);
    narysujZKryciem(ctx, element.krycie, widoczny, (ctx) => narysujLinie(ctx, element, punkty));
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
    const punkty = punktyKreski(element);
    return punkty.some((cel, i) => {
      const od = punkty[Math.max(0, i - 1)];
      const czesc = najblizszaCzesc(punkt, od, cel);
      const polowaLinii = pomiedzy(
        promienLinii(element.grubosc, od.nacisk),
        promienLinii(element.grubosc, cel.nacisk),
        czesc,
      );
      return odleglosc(punkt, punktPomiedzy(od, cel, czesc)) <= promien + polowaLinii;
    });
  },

  przesun(element, dx, dy) {
    return { ...element, x: element.x + dx, y: element.y + dy };
  },
};

function pociagnijLinie(ctx: CanvasRenderingContext2D, { kolor, grubosc }: Kreska, punkty: PunktKreski[]) {
  ctx.strokeStyle = kolor;
  ctx.lineWidth = grubosc;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(punkty[0].x, punkty[0].y);
  if (punkty.length === 1) ctx.lineTo(punkty[0].x, punkty[0].y); // kropka
  for (const { x, y } of punkty.slice(1)) ctx.lineTo(x, y);
  ctx.stroke();
}

/**
 * Linia o zmiennej grubości: koło w każdym punkcie i czworokąt od poprzedniego, także z poprzedniej porcji.
 * Wszystko obiega się w tę samą stronę, więc tam, gdzie części na siebie zachodzą, nie ma dziur.
 */
function wypelnijLinie(ctx: CanvasRenderingContext2D, { kolor, grubosc }: Kreska, punkty: PunktKreski[]) {
  ctx.fillStyle = kolor;
  ctx.beginPath();
  punkty.forEach((punkt, i) => {
    if (i > 0 && i % PORCJA === 0) {
      ctx.fill();
      ctx.beginPath();
    }
    const promien = promienLinii(grubosc, punkt.nacisk);
    ctx.moveTo(punkt.x + promien, punkt.y);
    ctx.arc(punkt.x, punkt.y, promien, 0, 2 * Math.PI);
    if (i > 0) dodajOdcinek(ctx, punkty[i - 1], promienLinii(grubosc, punkty[i - 1].nacisk), punkt, promien);
  });
  ctx.fill();
}

function dodajOdcinek(ctx: CanvasRenderingContext2D, od: Punkt, promienOd: number, cel: Punkt, promienCelu: number) {
  const dlugosc = odleglosc(od, cel);
  if (dlugosc === 0) return;
  // Wektor długości 1, prostopadły do odcinka.
  const px = (cel.y - od.y) / dlugosc;
  const py = -(cel.x - od.x) / dlugosc;
  ctx.moveTo(od.x + px * promienOd, od.y + py * promienOd);
  ctx.lineTo(cel.x + px * promienCelu, cel.y + py * promienCelu);
  ctx.lineTo(cel.x - px * promienCelu, cel.y - py * promienCelu);
  ctx.lineTo(od.x - px * promienOd, od.y - py * promienOd);
  ctx.closePath();
}
