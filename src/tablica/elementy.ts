/**
 * Jedyne miejsce ze stanem elementów tablicy. O każdym pamięta, co ma serwer i co zmieniłem ja, a serwer jeszcze tego nie
 * potwierdził. Na ekranie wygrywa moja zmiana, więc nie czeka na sieć, a po odrzuceniu wraca stan serwera.
 */
import { nachodza, otoczenie, suma, type Obrys, type Punkt } from "./geometria";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";

/** Jedna operacja z listy zmian opisanej w PROTOKOL.md serwera. */
export type Zmiana<Element = ElementTablicy> =
  | { operacja: "dodaj" | "zmien"; element: Element }
  | { operacja: "usun"; id: string };

/** `dodaj` z samym `id` przywraca element, który usunąłem. */
export type MojaZmiana = Zmiana | { operacja: "dodaj"; id: string };

/** Zmiany, które zapisują się w całości albo wcale. */
export interface Lista {
  id: string;
  zmiany: MojaZmiana[];
}

/** `kolejnosc` mówi, co leży wyżej. Ustala ją serwer. */
export type ElementZSerwera = ElementTablicy & { kolejnosc: number };

/** Co po zmianach trzeba narysować. */
export interface DoNarysowania {
  /** Elementy, których nie było. Leżą nad pozostałymi, więc wystarczy je dorysować. */
  nowe: Set<ElementTablicy>;
  /** Obszar, który trzeba narysować od nowa, bo coś się w nim zmieniło lub zniknęło. */
  zmieniony: Obrys | null;
}

/** Element razem ze swoim miejscem. Nigdy się nie zmienia: nowy stan, nawet taki sam, to nowy obiekt. */
export interface Polozony {
  element: ElementTablicy;
  obrys: Obrys;
  kolejnosc: number;
}

/** `null` w miejscu elementu znaczy, że go nie ma. */
interface Wpis {
  zSerwera: Polozony | null;
  /** Od najstarszej. */
  moje: { lista: Lista; stan: Polozony | null }[];
}

const NAD_WSZYSTKIM = Infinity; // kolejność mojego nowego elementu, dopóki nie poda jej serwer

export class Elementy {
  /** Płótno, które rysuje zmiany. */
  poZmianie?: (doNarysowania: DoNarysowania) => void;

  private wpisy = new Map<string, Wpis>();
  private niepotwierdzone = new Set<Lista>();
  /**
   * Ostatni wygląd i miejsce elementów, które sam zmieniałem. Dzięki temu przywrócony widać od razu, także wtedy, gdy jego
   * kawałka nie ma już w pamięci.
   */
  private zapamietane = new Map<string, Polozony>();
  private najwyzszaZSerwera = -Infinity;

  /** Moja zmiana: widać ją od razu, a na odpowiedź serwera czeka do `zatwierdz` albo `wycofaj`. */
  wykonaj(lista: Lista) {
    this.niepotwierdzone.add(lista);
    this.popraw(lista.zmiany.map((zmiana) => [idZmiany(zmiana), (wpis) => {
      const przed = widoczny(wpis);
      const stan = this.poMojej(zmiana, przed);
      const doZapamietania = stan ?? przed;
      if (doZapamietania) this.zapamietane.set(idZmiany(zmiana), doZapamietania);
      wpis.moje.push({ lista, stan });
    }]));
  }

  private poMojej(zmiana: MojaZmiana, przed: Polozony | null): Polozony | null {
    if (zmiana.operacja === "usun") return null;
    if ("id" in zmiana) return this.zapamietane.get(zmiana.id) ?? null;
    return poloz(zmiana.element, przed?.kolejnosc ?? NAD_WSZYSTKIM);
  }

  /** Lista, która wykonana zaraz po podanej przywróci obecny stan. */
  odwroc(zmiany: MojaZmiana[]): MojaZmiana[] {
    return zmiany.map((zmiana) => this.odwrotna(zmiana)).reverse();
  }

  private odwrotna(zmiana: MojaZmiana): MojaZmiana {
    const id = idZmiany(zmiana);
    if (zmiana.operacja === "dodaj") return { operacja: "usun", id };
    if (zmiana.operacja === "usun") return { operacja: "dodaj", id };
    const wpis = this.wpisy.get(id);
    const przed = (wpis && widoczny(wpis)) ?? this.zapamietane.get(id)!; // zmieniam to, co widzę albo już zmieniałem
    return { operacja: "zmien", element: przed.element };
  }

  /** Serwer zapisał moją listę i podał miejsca jej elementów. Nie ma wśród nich tego, czego nie dało się przywrócić. */
  zatwierdz(lista: Lista, kolejnosc: Record<string, number>) {
    this.zdejmij(lista, (wpis, id, stan) => {
      if (!stan) wpis.zSerwera = null;
      if (!stan || !(id in kolejnosc)) return;
      const naMiejscu = (polozony: Polozony) => ({ ...polozony, kolejnosc: kolejnosc[id] });
      wpis.zSerwera = naMiejscu(stan);
      // Element ma jedno miejsce przez całe życie, więc dotyczy ono też moich późniejszych zmian i przywracania.
      for (const moja of wpis.moje) moja.stan &&= naMiejscu(moja.stan);
      this.zapamietane.set(id, naMiejscu(this.zapamietane.get(id)!));
    });
  }

  /** Moja lista przestaje się liczyć. Zostaje to, co mówi serwer. */
  wycofaj(lista: Lista) {
    this.zdejmij(lista);
  }

  /** Zmiany zapisane na serwerze przez innych. */
  przyjmij(zmiany: Zmiana<ElementZSerwera>[]) {
    this.popraw(zmiany.map((zmiana) => [idZmiany(zmiana), (wpis) => {
      wpis.zSerwera = zmiana.operacja === "usun" ? null : poloz(zmiana.element, zmiana.element.kolejnosc);
    }]));
  }

  /** To, co ma serwer w obszarze. Moich niepotwierdzonych zmian tu nie widać. */
  zSerwera(obszar: Obrys): Set<Polozony> {
    const stany = [...this.wpisy.values()].flatMap(({ zSerwera }) => zSerwera ?? []);
    return new Set(stany.filter(({ obrys }) => nachodza(obrys, obszar)));
  }

  /** Usuwa z pamięci wybrane elementy z serwera. Moich niepotwierdzonych zmian nie rusza. */
  zapomnij(ktore: (stan: Polozony) => boolean) {
    const wybrane = [...this.wpisy].filter(([, { zSerwera }]) => zSerwera && ktore(zSerwera));
    this.przyjmij(wybrane.map(([id]) => ({ operacja: "usun", id })));
  }

  /** Od najniższego do najwyższego. */
  wObszarze(obszar: Obrys): ElementTablicy[] {
    const wynik: Polozony[] = [];
    for (const wpis of this.wpisy.values()) {
      const polozony = widoczny(wpis);
      if (polozony && nachodza(polozony.obrys, obszar)) wynik.push(polozony);
    }
    // Moje nowe elementy mają równą kolejność, więc zostają w tej, w której powstały.
    wynik.sort((a, b) => (a.kolejnosc === b.kolejnosc ? 0 : a.kolejnosc - b.kolejnosc));
    return wynik.map(({ element }) => element);
  }

  trafione(punkt: Punkt, promien: number): ElementTablicy[] {
    return this.wObszarze(otoczenie(punkt, promien)).filter((element) =>
      rodzajElementu(element).trafiony(element, punkt, promien),
    );
  }

  private zdejmij(lista: Lista, najpierw?: (wpis: Wpis, id: string, stan: Polozony | null) => void) {
    this.niepotwierdzone.delete(lista);
    this.popraw([...new Set(lista.zmiany.map(idZmiany))].map((id) => [id, (wpis) => {
      const zTejListy = wpis.moje.filter((moja) => moja.lista === lista);
      najpierw?.(wpis, id, zTejListy[zTejListy.length - 1].stan);
      wpis.moje = wpis.moje.filter((moja) => moja.lista !== lista);
    }]));
  }

  /** Jedyna droga zmiany wpisów: porównuje, co było widać przed zmianą i po niej, i mówi płótnu, co narysować. */
  private popraw(poprawki: [id: string, poprawka: (wpis: Wpis) => void][]) {
    const nowe = new Set<ElementTablicy>();
    const zmienione: Obrys[] = [];
    for (const [id, poprawka] of poprawki) {
      const znany = this.wpisy.get(id);
      const wpis = znany ?? { zSerwera: null, moje: [] };
      const przed = widoczny(wpis);
      poprawka(wpis);
      const po = widoczny(wpis);
      if (wpis.zSerwera || wpis.moje.length > 0) this.wpisy.set(id, wpis);
      else this.wpisy.delete(id);

      if (przed?.element !== po?.element) {
        if (przed) zmienione.push(przed.obrys);
        // Znany, choć niewidoczny, to usunięty przed chwilą: wraca na swoje miejsce, które może być pod innymi.
        if (po && !znany && this.naWierzchu(po)) nowe.add(po.element);
        else if (po) zmienione.push(po.obrys);
      } else if (przed && po && this.schodziPodInny(przed, po)) {
        zmienione.push(po.obrys);
      }
      if (wpis.zSerwera) this.najwyzszaZSerwera = Math.max(this.najwyzszaZSerwera, wpis.zSerwera.kolejnosc);
    }
    if (nowe.size > 0 || zmienione.length > 0) {
      this.poZmianie?.({ nowe, zmieniony: zmienione.length > 0 ? zmienione.reduce(suma) : null });
    }
  }

  /** Czy ten sam element trafił pod coś, nad czym dotąd leżał. */
  private schodziPodInny(przed: Polozony, po: Polozony): boolean {
    if (po.kolejnosc >= przed.kolejnosc) return false;
    return [...this.wpisy.values()].some((wpis) => {
      const inny = widoczny(wpis);
      return inny && inny.kolejnosc > po.kolejnosc && inny.kolejnosc < przed.kolejnosc && nachodza(inny.obrys, po.obrys);
    });
  }

  private naWierzchu({ kolejnosc }: Polozony): boolean {
    if (kolejnosc === NAD_WSZYSTKIM) return true;
    return this.niepotwierdzone.size === 0 && kolejnosc > this.najwyzszaZSerwera;
  }
}

function idZmiany(zmiana: MojaZmiana): string {
  return "id" in zmiana ? zmiana.id : zmiana.element.id;
}

function poloz(element: ElementTablicy, kolejnosc: number): Polozony {
  return { element, obrys: rodzajElementu(element).obrys(element), kolejnosc };
}

function widoczny({ zSerwera, moje }: Wpis): Polozony | null {
  return moje.length > 0 ? moje[moje.length - 1].stan : zSerwera;
}
