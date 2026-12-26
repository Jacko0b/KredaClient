/** Wypełnianie linii o zmiennej grubości, wspólne dla kreski pena i śladu lasera. */
import { odleglosc, type Obrys } from "./geometria";
import { luki, podzielNaOdcinki, type PunktLinii } from "./krzywa";

// Odcinków w jednym fill(). Jego czas rośnie dużo szybciej niż ich liczba.
const PORCJA = 10;
// W pikselach płótna. Linia z odcinków przy 0,25 leży już prawie na krzywej, ale w powiększeniu widać na grubej linii kanty.
const DOKLADNOSC_RYSOWANIA = 0.05;

/**
 * Linia o zmiennej grubości albo kropka: czworokąt wzdłuż każdego odcinka i koło na jego końcu. Koło na początku ma tylko
 * pierwszy, bo przed innymi leży albo koło poprzedniego, albo część linii spoza obszaru. Wszystko obiega się w tę samą
 * stronę, więc tam, gdzie części na siebie zachodzą, nie ma dziur.
 */
export function wypelnijLinie(ctx: CanvasRenderingContext2D, punkty: PunktLinii[], kolor: string, obszar: Obrys) {
  const skala = ctx.getTransform().a;
  const odcinki = podzielNaOdcinki(luki(punkty), DOKLADNOSC_RYSOWANIA / skala, obszar);
  ctx.fillStyle = kolor;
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
