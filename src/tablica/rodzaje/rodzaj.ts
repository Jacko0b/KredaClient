/** Co musi umieć każdy rodzaj elementu. Dzięki temu rysowanie i narzędzia działają ze wszystkimi tak samo. */
import type { Obrys, Punkt } from "../geometria";

/** Elementy się nie zmieniają: przesunięcie lub nowy wygląd to nowy obiekt z tym samym `id`. */
export interface Rodzaj<Element> {
  /** Rysuje element na płótnie ustawionym na współrzędne tablicy. */
  narysuj(ctx: CanvasRenderingContext2D, element: Element): void;
  obrys(element: Element): Obrys;
  /** Czy element leży nie dalej od punktu niż `promien`. */
  trafiony(element: Element, punkt: Punkt, promien: number): boolean;
  przesun(element: Element, dx: number, dy: number): Element;
}
