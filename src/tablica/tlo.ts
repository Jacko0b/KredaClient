/** Tło tablicy: siatka bladych kropek, przyczepiona do tablicy, a nie do ekranu. */
import type { Obrys } from "./geometria";
import type { Uklad } from "./widok";

const ODSTEP = 300;
const PROMIEN = 15;
const KOLOR = "#d0d0d0";

export function narysujKropki(ctx: CanvasRenderingContext2D, obszar: Obrys, { a, e, f }: Uklad) {
  const pierwsza = (poczatek: number) => Math.floor(poczatek / ODSTEP) * ODSTEP;
  // Daleko od początku płótno gubi dokładność wielkich współrzędnych, więc dostaje od razu swoje piksele.
  ctx.resetTransform();
  ctx.fillStyle = KOLOR;
  ctx.beginPath();
  for (let x = pierwsza(obszar.x0); x <= obszar.x1 + PROMIEN; x += ODSTEP) {
    for (let y = pierwsza(obszar.y0); y <= obszar.y1 + PROMIEN; y += ODSTEP) {
      ctx.moveTo((x + PROMIEN) * a + e, y * a + f);
      ctx.arc(x * a + e, y * a + f, PROMIEN * a, 0, 2 * Math.PI);
    }
  }
  ctx.fill();
}
