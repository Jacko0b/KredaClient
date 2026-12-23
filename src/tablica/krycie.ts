/**
 * Krycie nałożone raz na cały element. Dzięki temu element może powstać z wielu zachodzących na siebie części
 * i nie ciemnieje tam, gdzie się stykają.
 */
import type { Obrys } from "./geometria";

/**
 * `narysuj` rysuje element w pełnym kryciu, we współrzędnych tablicy i w granicach obrysu.
 * Krycie jest w procentach.
 */
export function narysujZKryciem(
  ctx: CanvasRenderingContext2D,
  krycie: number,
  obrys: Obrys,
  narysuj: (ctx: CanvasRenderingContext2D) => void,
) {
  if (krycie === 100) {
    narysuj(ctx);
    return;
  }
  const uklad = ctx.getTransform();
  const { x, y, width, height } = widocznePiksele(ctx.canvas, uklad, obrys);
  if (width <= 0 || height <= 0) return;

  const pomocnicze = document.createElement("canvas");
  pomocnicze.width = width;
  pomocnicze.height = height;
  const pomocniczyCtx = pomocnicze.getContext("2d")!;
  pomocniczyCtx.setTransform(uklad.a, 0, 0, uklad.d, uklad.e - x, uklad.f - y);
  narysuj(pomocniczyCtx);

  ctx.save();
  ctx.resetTransform();
  ctx.globalAlpha = krycie / 100;
  ctx.drawImage(pomocnicze, x, y);
  ctx.restore();
}

/** Prostokąt z całych pikseli płótna, który zakrywa obrys i nie wychodzi poza płótno. */
function widocznePiksele(plotno: HTMLCanvasElement, uklad: DOMMatrix, { x0, y0, x1, y1 }: Obrys) {
  const x = Math.max(0, Math.floor(x0 * uklad.a + uklad.e));
  const y = Math.max(0, Math.floor(y0 * uklad.d + uklad.f));
  const width = Math.min(plotno.width, Math.ceil(x1 * uklad.a + uklad.e)) - x;
  const height = Math.min(plotno.height, Math.ceil(y1 * uklad.d + uklad.f)) - y;
  return { x, y, width, height };
}
