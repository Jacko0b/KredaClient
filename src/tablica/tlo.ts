/** Tło tablicy: siatka bladych kropek, przyczepiona do tablicy, a nie do ekranu. */
import type { Obrys } from "./geometria";

const ODSTEP = 300;
const PROMIEN = 10;
const KOLOR = "#dcdcdc";

export function narysujKropki(ctx: CanvasRenderingContext2D, obszar: Obrys) {
  const pierwsza = (poczatek: number) => Math.floor(poczatek / ODSTEP) * ODSTEP;
  ctx.fillStyle = KOLOR;
  ctx.beginPath();
  for (let x = pierwsza(obszar.x0); x <= obszar.x1 + PROMIEN; x += ODSTEP) {
    for (let y = pierwsza(obszar.y0); y <= obszar.y1 + PROMIEN; y += ODSTEP) {
      ctx.moveTo(x + PROMIEN, y);
      ctx.arc(x, y, PROMIEN, 0, 2 * Math.PI);
    }
  }
  ctx.fill();
}
