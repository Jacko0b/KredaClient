/** Atrapa pisma dla testów: jsdom nie zna szerokości liter, więc każdy znak ma szerokość połowy swojego rozmiaru. */
import { vi } from "vitest";

/** Kontekst płótna, który zapamiętuje, co i gdzie napisano. */
export function atrapaPisma() {
  const napisane: { tekst: string; x: number; y: number; skala: number; kolor: string }[] = [];
  let miejsce = { x: 0, y: 0 };
  let skala = 1;
  const ctx = {
    font: "", textRendering: "", fillStyle: "",
    save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(), rect: vi.fn(), clip: vi.fn(),
    translate: (x: number, y: number) => { miejsce = { x, y }; },
    scale: (s: number) => { skala = s; },
    measureText: (tekst: string) => ({ width: tekst.length * 50 }),
    fillText: (tekst: string) => void napisane.push({ tekst, ...miejsce, skala, kolor: ctx.fillStyle }),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, napisane };
}

/** Od tej chwili każde płótno w teście pisze atrapą. */
export function udawajPismo() {
  const { ctx } = atrapaPisma();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as never);
}
