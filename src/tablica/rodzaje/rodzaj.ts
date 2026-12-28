/** Co musi umieć każdy rodzaj elementu. Dzięki temu rysowanie i narzędzia działają ze wszystkimi tak samo. */
import type { Obrys, Punkt } from "../geometria";
import type { ZnajdzBitmape } from "./obraz";

/** Końce elementu, który jest prostą linią. */
export interface Konce {
  poczatek: Punkt;
  koniec: Punkt;
}

export const KONCE = ["poczatek", "koniec"] as const;

/** Miejsce na obrysie innego elementu: `x` i `y` to część jego szerokości i wysokości, od 0 do 1. */
export interface Przypiecie extends Punkt {
  /** Identyfikator celu. */
  element: string;
}

/** Wolnego końca tu nie ma. */
export type Przypiecia = Partial<Record<keyof Konce, Przypiecie>>;

/** Elementy się nie zmieniają: przesunięcie lub nowy wygląd to nowy obiekt z tym samym `id`. */
export interface Rodzaj<Element> {
  /**
   * Rysuje element na płótnie ustawionym na współrzędne tablicy. Tego, co leży poza `obszar`, i tak nie będzie widać.
   * `znajdzBitmape` jest dla rodzaju, który pokazuje plik.
   */
  narysuj(ctx: CanvasRenderingContext2D, element: Element, obszar: Obrys, znajdzBitmape: ZnajdzBitmape): void;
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
    przypiecia(element: Element): Przypiecia;
    zmien(element: Element, konce: Konce, przypiecia: Przypiecia): Element;
  };
  /** Ma je rodzaj, do którego obrysu można przypiąć koniec strzałki. */
  cel?: {
    /** Czy linia obrysu leży nie dalej od punktu niż `promien`. Wnętrze się nie liczy, także wypełnione. */
    przyObrysie(element: Element, punkt: Punkt, promien: number): boolean;
    /** Najbliższe punktowi miejsce na środku linii obrysu. */
    najblizszeMiejsce(element: Element, punkt: Punkt): Omit<Przypiecie, "element">;
    /** Punkt tablicy w tym miejscu. */
    punkt(element: Element, miejsce: Punkt): Punkt;
    /** Dodaje do ścieżki obrys elementu wpisany w podany prostokąt. */
    dodajObrys(ctx: CanvasRenderingContext2D, element: Element, prostokat: Obrys): void;
  };
}
