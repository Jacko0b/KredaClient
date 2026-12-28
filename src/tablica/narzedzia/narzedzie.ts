/** Co musi umieć każde narzędzie i co dostaje od płótna. Narzędzie nie zna zdarzeń przeglądarki ani warstw. */
import type { MojaZmiana, Polozony } from "../elementy";
import type { Obrys, Odcinek, Punkt } from "../geometria";
import type { ElementTablicy } from "../rodzaje";
import type { PunktKreski } from "../rodzaje/kreska";
import type { StylKsztaltu } from "../rodzaje/ksztalt";
import type { Tekst } from "../rodzaje/tekst";
import type { ZmianaRozmiaru } from "../skalowanie";
import type { DowolnyUchwyt } from "../uchwyty";

/** Miejsce na tablicy i nacisk, jeśli to pen. */
export interface PunktWskaznika extends PunktKreski {
  /** Palec trafia mniej dokładnie niż mysz i pen. */
  palec?: true;
  /** Wciśnięty klawisz Shift. */
  shift?: true;
}

/**
 * Co złapie naciśnięcie: element do przesunięcia, koniec linii albo uchwyt ramki, który ciągnie się w podanym kierunku,
 * nazwanym jak w CSS.
 */
export type Zlapane = "element" | "koniecLinii" | "nwse" | "nesw" | "ns" | "ew";

export interface Narzedzie {
  /** Narzędzie przesuwa tablicę, zamiast ją zmieniać: dostaje jeden punkt na ruch i ma inny kursor. */
  przesuwaWidok?: true;
  /** Narzędzie tylko coś pokazuje, więc jego ruchu nie ma czego cofać ani przerywać. */
  tylkoPokazuje?: true;
  /** Co złapie naciśnięcie w tym miejscu. Null, gdy nic. Niczego nie zmienia. */
  zlapie?(punkt: PunktWskaznika): Zlapane | null;
  nacisnieto(punkt: PunktWskaznika): void;
  /** Dostaje wszystkie punkty od poprzedniego wywołania, bo przeglądarka zbiera je i oddaje raz na klatkę. */
  przesunieto(punkty: PunktWskaznika[]): void;
  puszczono(): void;
}

export interface Otoczenie {
  /** Kreski biorą z niego kolor, grubość i krycie. Pola wypełnienia i braku obrysu dotyczą tylko kształtów. */
  styl: StylKsztaltu;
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
  /** Czy punkt leży w ramce zaznaczenia. Zaznaczona sama linia jej nie ma. */
  wRamce(punkt: Punkt): boolean;
  /**
   * Pokazuje ramkę wybierania i zaznacza to, co leży w niej w całości. Z `przelacza` zaznaczone odejmuje, niezaznaczone
   * dodaje, a resztę zostawia. Zawsze liczy od zaznaczenia sprzed ramki. Null kończy wybieranie i zostawia jego wynik.
   */
  wybieraj(ramka: Obrys | null, przelacza?: boolean): void;
  /** Uchwyt ramki zaznaczenia albo końca linii, w którego pole o tym promieniu na tablicy trafia punkt. */
  uchwytPod(punkt: Punkt, promien: number): DowolnyUchwyt | undefined;
  /**
   * Pokazuje zaznaczone elementy przesunięte o tyle od miejsc, w których były przy pierwszym wywołaniu, tylko na tym
   * ekranie.
   */
  przenies(droga: Odcinek): void;
  /** Tak samo pokazuje je w nowym rozmiarze, liczonym od tego, który miały przy pierwszym wywołaniu. */
  zmienRozmiar(zmiana: ZmianaRozmiaru<DowolnyUchwyt>): void;
  /**
   * Przenoszone albo skalowane elementy bez tych, które ktoś w tym czasie usunął: `zlapane` sprzed ruchu, a `rysowane`
   * w tej samej kolejności i w nowym rozmiarze.
   */
  ruszane(): { zlapane: Polozony[]; rysowane: Polozony[] } | null;
  /** Kończy przenoszenie i zmianę rozmiaru: elementy znów widać tam, gdzie są naprawdę. */
  przestanRuszac(): void;
  /**
   * Jedno działanie, które cofa się w całości. Każda jego lista zmian zapisuje się osobno, bo razem mogłyby nie zmieścić
   * się w wiadomości.
   */
  wykonaj(listy: MojaZmiana[][]): void;
  /** Otwiera pole do pisania: nowe w miejscu kliknięcia albo z podanym tekstem do poprawy. */
  pisz(miejsce: Punkt, poprawiany?: Tekst): void;
  /** Dopisuje część mojego śladu lasera. Pierwszy punkt to koniec poprzedniej części tego samego ruchu. */
  swiec(punkty: Punkt[]): void;
  /** Przesuwa widok o podany odcinek tablicy. */
  przesunWidok(dx: number, dy: number): void;
}
