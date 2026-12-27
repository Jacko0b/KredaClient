/** Obraz: plik z serwera pokazany w prostokącie. Dopóki nie ma go w przeglądarce, widać szare pole. Pola opisuje PROTOKOL.md serwera. */
import { nachodza, otoczenie, przeskalowany } from "../geometria";
import type { Rodzaj } from "./rodzaj";

const KOLOR_POLA = "#e6e6e6";

export interface Obraz {
  id: string;
  rodzaj: "obraz";
  /** Wskazuje plik. */
  skrot: string;
  /** Lewy górny róg. */
  x: number;
  y: number;
  szerokosc: number;
  wysokosc: number;
}

/** Gotowy obraz tego elementu, jeśli przeglądarka już go ma. */
export type ZnajdzBitmape = (element: Obraz) => ImageBitmap | undefined;

export const obraz: Rodzaj<Obraz> = {
  narysuj(ctx, element, _obszar, znajdzBitmape) {
    const { x, y, szerokosc, wysokosc } = element;
    const bitmapa = znajdzBitmape(element);
    if (bitmapa) {
      ctx.drawImage(bitmapa, x, y, szerokosc, wysokosc);
    } else {
      ctx.fillStyle = KOLOR_POLA;
      ctx.fillRect(x, y, szerokosc, wysokosc);
    }
  },

  obrys({ x, y, szerokosc, wysokosc }) {
    return { x0: x, y0: y, x1: x + szerokosc, y1: y + wysokosc };
  },

  trafiony(element, punkt, promien) {
    return nachodza(obraz.obrys(element), otoczenie(punkt, promien));
  },

  przesun(element, dx, dy) {
    return { ...element, x: element.x + dx, y: element.y + dy };
  },

  skaluj(element, skalaX, skalaY, wzgledem) {
    return {
      ...element,
      ...przeskalowany(element, skalaX, skalaY, wzgledem),
      szerokosc: przeskalowanyBok(element.szerokosc, skalaX),
      wysokosc: przeskalowanyBok(element.wysokosc, skalaY),
    };
  },

  trzymaProporcje: true,
};

/** Bardzo wąski obraz nie może zniknąć, bo serwer nie przyjmuje boku o zerowej długości. */
function przeskalowanyBok(bok: number, skala: number): number {
  return skala === 0 ? 0 : Math.max(1, Math.round(bok * skala));
}
