/** Testy rysowania: ruchy idą do serwera tylko przy działającym połączeniu, a bez niego kreska powstaje lokalnie. */
import { HubConnectionState, type HubConnection } from "@microsoft/signalr";
import { fireEvent, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDrawing } from "./useDrawing";

function draw(state: HubConnectionState) {
  const canvas = document.createElement("canvas");
  const ctx = {
    beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), closePath: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
  const invoke = vi.fn().mockResolvedValue(undefined);
  const connection = { state, invoke, on: vi.fn(), off: vi.fn() } as unknown as HubConnection;
  const color = { r: 0, g: 0, b: 0, a: 1 };

  renderHook(() =>
    useDrawing("Pencil", { current: canvas }, { current: null }, ctx, color, 1, connection, "Ala"),
  );
  fireEvent.mouseDown(canvas);
  fireEvent.mouseMove(canvas);
  fireEvent.mouseUp(canvas);

  return { ctx, invoke };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useDrawing", () => {
  it("przy połączeniu wysyła ruchy i niczego nie wypisuje", () => {
    const log = vi.spyOn(console, "log");

    const { invoke } = draw(HubConnectionState.Connected);

    expect(invoke).toHaveBeenCalledWith("SendUserAction", expect.objectContaining({ tool: "Pencil" }));
    expect(log).not.toHaveBeenCalled();
  });

  it("bez połączenia rysuje lokalnie i nic nie wysyła", () => {
    const { ctx, invoke } = draw(HubConnectionState.Disconnected);

    expect(ctx.stroke).toHaveBeenCalled();
    expect(invoke).not.toHaveBeenCalled();
  });
});
