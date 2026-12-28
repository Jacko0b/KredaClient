/** Co musi umieć każdy rodzaj elementu. Dzięki temu rysowanie i narzędzia działają ze wszystkimi tak samo. */
import type { Obrys, Punkt } from "../geometria";
import type { ZnajdzBitmape } from "./obraz";

/** Końce elementu, który jest prostą linią. */
export interface Konce {
  poczatek: Punkt;
  koniec: Punkt;
}

/** To, co przeglądarka musi najpierw pobrać, żeby narysować niektóre rodzaje. Pierwsze pytanie zaczyna pobieranie. */
export interface Zasoby {
  znajdzBitmape: ZnajdzBitmape;
  /** Dopóki nie jest gotowa, tekstu nie widać. */
  czcionkaGotowa(): boolean;
}

/** Elementy się nie zmieniają: przesunięcie lub nowy wygląd to nowy obiekt z tym samym `id`. */
export interface Rodzaj<Element> {
  /**
   * Rysuje element na płótnie ustawionym na współrzędne tablicy. Tego, co leży poza `obszar`, i tak nie będzie widać.
   */
  narysuj(ctx: CanvasRenderingContext2D, element: Element, obszar: Obrys, zasoby: Zasoby): void;
  obrys(element: Element): Obrys;
  /** Czy element leży nie dalej od punktu niż `promien`. */
  trafiony(element: Element, punkt: Punkt, promien: number): boolean;
  przesun(element: Element, dx: number, dy: number): Element;
  /**
   * Skaluje położenie i wymiary względem punktu, który stoi w miejscu, ale nie grubość linii. Skale nie są ujemne, a przy
   * zerowych zostaje z obrysu tylko to, co się nie skaluje.
   */
  skaluj(element: Element, skalaX: number, skalaY: number, wzgledem: Punkt): Element;
  /** Zmiana rozmiaru zaznaczenia z tym elementem zawsze zachowuje proporcje. */
  trzymaProporcje?: true;
  /** Ma je rodzaj, który zaznaczony sam zamiast ramki dostaje uchwyty na dwóch końcach. */
  konce?: {
    podaj(element: Element): Konce;
    zmien(element: Element, konce: Konce): Element;
  };
}
