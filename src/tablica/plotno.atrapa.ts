/** Wspólne przygotowanie testów płótna: atrapy tego, czego nie ma w jsdom, i płótno, które reaguje na udawany wskaźnik. */
import { afterEach, beforeEach, vi, type Mock } from "vitest";
import { Elementy } from "./elementy";
import { utworzPlotno } from "./plotno";
import { kreskaZPunktow } from "./rodzaje/kreska";

export const STYL = { kolor: "#000000", grubosc: 30, krycie: 100 };

function atrapaPlotna() {
  const funkcje = [
    "save", "restore", "setTransform", "beginPath", "rect", "clip", "moveTo", "arc", "fill", "clearRect", "drawImage", "resetTransform",
    "roundRect", "fillRect", "stroke", "setLineDash", "quadraticCurveTo", "lineTo",
  ] as const;
  const atrapy = Object.fromEntries(funkcje.map((nazwa) => [nazwa, vi.fn()])) as Record<(typeof funkcje)[number], Mock>;
  return { ...atrapy, getTransform: () => ({ a: 0.1 }) };
}

export let ctx: ReturnType<typeof atrapaPlotna>;
/** Zgłasza płótnu nowy rozmiar okna, jak przeglądarka. */
export let zmienRozmiar: () => void;

/** Każdy plik testów płótna woła to raz, przed testami. */
export function udawajPrzegladarke() {
  // jsdom nie rysuje, nie mierzy elementów i nie przechwytuje wskaźnika.
  beforeEach(() => {
    ctx = atrapaPlotna();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as never);
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    vi.stubGlobal("ResizeObserver", class {
      constructor(poZmianie: () => void) { zmienRozmiar = poZmianie; }
      observe() {}
      disconnect() {}
    });
    vi.stubGlobal("matchMedia", () => new EventTarget());
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
}

let ostatniaKolejnosc = 0;

/** Płótno z pustą tablicą i atrapami słuchaczy. */
export function przygotuj() {
  const kontener = document.createElement("div");
  kontener.setPointerCapture = vi.fn();
  const wykonaj = vi.fn();
  const poRuchu = vi.fn();
  const poPorzuceniu = vi.fn();
  const poWidoku = vi.fn();
  const poProcencie = vi.fn();
  const poMoznaWrocic = vi.fn();
  const poCzyZaznaczono = vi.fn();
  const poGrotach = vi.fn();
  const poRuszeniuWidoku = vi.fn();
  const elementy = new Elementy();
  const zamknijOtwarte = vi.fn(() => false);
  const pobierzObraz = vi.fn(() => new Promise<Blob>(() => {}));
  const sluchacze = {
    pobierzObraz, zamknijOtwarte, wykonaj, poRuchu, poPorzuceniu, poWidoku, poRuszeniuWidoku, poProcencie, poMoznaWrocic, poCzyZaznaczono,
    poGrotach,
  };
  const plotno = utworzPlotno(kontener, elementy, sluchacze);
  const wskaznik = (typ: string, clientX: number, clientY: number, pointerId = 1, pointerType = "mouse") => {
    const opis = { clientX, clientY, pointerId, pointerType };
    kontener.dispatchEvent(new PointerEvent(typ, { ...opis, coalescedEvents: [new PointerEvent(typ, opis)] }));
  };
  const dodajKropke = (id: string, x: number, y: number) =>
    elementy.przyjmij([
      { operacja: "dodaj", element: { ...kreskaZPunktow(id, STYL, [{ x, y }]), kolejnosc: ++ostatniaKolejnosc, wersja: 0 } },
    ]);
  return { kontener, elementy, ...sluchacze, plotno, wskaznik, dodajKropke };
}
