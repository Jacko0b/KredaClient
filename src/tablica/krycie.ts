/**
 * Krycie nałożone raz na cały element. Dzięki temu element może powstać z wielu zachodzących na siebie części
 * i nie ciemnieje tam, gdzie się stykają.
 */
import type { Obrys } from "./geometria";
import { obszarWUkladzie } from "./widok";

/** `narysuj` rysuje element w pełnym kryciu, a widać z niego tylko podany obszar tablicy. Krycie jest w procentach. */
export function narysujZKryciem(
  ctx: CanvasRenderingContext2D,
  krycie: number,
  obszar: Obrys,
  narysuj: (ctx: CanvasRenderingContext2D) => void,
) {
  if (krycie === 100) {
    narysuj(ctx);
    return;
  }
  const uklad = ctx.getTransform();
  const { x0, y0, x1, y1 } = obszarWUkladzie(uklad, obszar);
  if (x1 <= x0 || y1 <= y0) return;

  const pomocnicze = document.createElement("canvas");
  pomocnicze.width = x1 - x0;
  pomocnicze.height = y1 - y0;
  const pomocniczyCtx = pomocnicze.getContext("2d")!;
  pomocniczyCtx.setTransform(uklad.a, 0, 0, uklad.a, uklad.e - x0, uklad.f - y0);
  narysuj(pomocniczyCtx);

  ctx.save();
  ctx.resetTransform();
  ctx.globalAlpha = krycie / 100;
  ctx.drawImage(pomocnicze, x0, y0);
  ctx.restore();
}
