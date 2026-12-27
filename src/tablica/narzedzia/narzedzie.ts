/** Co musi umieć każde narzędzie i co dostaje od płótna. Narzędzie nie zna zdarzeń przeglądarki ani warstw. */
import type { MojaZmiana } from "../elementy";
import type { Obrys, Odcinek, Punkt } from "../geometria";
import type { ElementTablicy } from "../rodzaje";
import type { PunktKreski, Styl } from "../rodzaje/kreska";

/** Miejsce na tablicy i nacisk, jeśli to pen. */
export interface PunktWskaznika extends PunktKreski {
  /** Palec trafia mniej dokładnie niż mysz i pen. */
  palec?: true;
  /** Wciśnięty klawisz Shift. */
  shift?: true;
}

export interface Narzedzie {
  /** Narzędzie przesuwa tablicę, zamiast ją zmieniać: dostaje jeden punkt na ruch i ma inny kursor. */
  przesuwaWidok?: true;
  /** Narzędzie tylko coś pokazuje, więc jego ruchu nie ma czego cofać ani przerywać. */
  tylkoPokazuje?: true;
  /** Czy naciśnięcie w tym miejscu złapie element, który da się przesunąć. Niczego nie zmienia. */
  zlapie?(punkt: PunktWskaznika): boolean;
  nacisnieto(punkt: PunktWskaznika): void;
  /** Dostaje wszystkie punkty od poprzedniego wywołania, bo przeglądarka zbiera je i oddaje raz na klatkę. */
  przesunieto(punkty: PunktWskaznika[]): void;
  puszczono(): void;
}

export interface Otoczenie {
  styl: Styl;
  /** Zamienia długość w pikselach CSS na długość na tablicy. */
  dlugoscNaTablicy(piksele: number): number;
  trafione(punkt: Punkt, promien: number): ElementTablicy[];
  /**
   * Zastępuje to, co widać w warstwie ruchu na żywo. `zmieniony` to obszar, w którym coś wygląda inaczej niż poprzednio:
   * tylko on rysuje się od nowa. Bez niego rysuje się cała warstwa.
   */
  pokazNaZywo(elementy: ElementTablicy[], zmieniony?: Obrys): void;
  /**
   * Elementów o tych identyfikatorach nie widać, dopóki trwa ruch. Każde wywołanie zastępuje poprzednie, a pusta lista
   * pokazuje wszystko.
   */
  ukryj(identyfikatory: string[]): void;
  /** Zastępuje moje zaznaczenie. Nie widzi go nikt inny. */
  zaznacz(identyfikatory: string[]): void;
  /** Dodaje element do zaznaczenia, a zaznaczony odejmuje. */
  przelacz(id: string): void;
  zaznaczony(id: string): boolean;
  /** Czy punkt leży w ramce zaznaczenia. */
  wRamce(punkt: Punkt): boolean;
  /**
   * Pokazuje ramkę wybierania i zaznacza to, co leży w niej w całości. Z `przelacza` zaznaczone odejmuje, niezaznaczone
   * dodaje, a resztę zostawia. Zawsze liczy od zaznaczenia sprzed ramki. Null kończy wybieranie i zostawia jego wynik.
   */
  wybieraj(ramka: Obrys | null, przelacza?: boolean): void;
  /**
   * Pokazuje zaznaczone elementy przesunięte o tyle od miejsc, w których były przy pierwszym wywołaniu, tylko na tym
   * ekranie. Null kończy przenoszenie.
   */
  przenies(droga: Odcinek | null): void;
  /** Przenoszone elementy w miejscach sprzed przenoszenia, bez tych, które ktoś w tym czasie usunął. */
  przenoszone(): ElementTablicy[];
  /**
   * Jedno działanie, które cofa się w całości. Każda jego lista zmian zapisuje się osobno, bo razem mogłyby nie zmieścić
   * się w wiadomości.
   */
  wykonaj(listy: MojaZmiana[][]): void;
  /** Dopisuje część mojego śladu lasera. Pierwszy punkt to koniec poprzedniej części tego samego ruchu. */
  swiec(punkty: Punkt[]): void;
  /** Przesuwa widok o podany odcinek tablicy. */
  przesunWidok(dx: number, dy: number): void;
}
