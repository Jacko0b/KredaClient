/** Testy rysowania: kreska powstaje tylko wtedy, gdy przycisk myszy jest wciśnięty. */
import { fireEvent, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useDrawing } from "./useDrawing";

function prepare() {
  const canvas = document.createElement("canvas");
  const ctx = {
    beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), closePath: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
  const color = { r: 0, g: 0, b: 0, a: 1 };
  const canvasRef = { current: canvas };

  renderHook(() => useDrawing("Pencil", canvasRef, ctx, color, 1, "Ala"));
  return { canvas, ctx };
}

describe("useDrawing", () => {
  it("rysuje przy wciśniętym przycisku", () => {
    const { canvas, ctx } = prepare();

    fireEvent.mouseDown(canvas);
    fireEvent.mouseMove(canvas);

    expect(ctx.stroke).toHaveBeenCalledOnce();
  });

  it("nie rysuje przed naciśnięciem ani po puszczeniu", () => {
    const { canvas, ctx } = prepare();

    fireEvent.mouseMove(canvas);
    fireEvent.mouseDown(canvas);
    fireEvent.mouseUp(canvas);
    fireEvent.mouseMove(canvas);

    expect(ctx.stroke).not.toHaveBeenCalled();
  });
});
