/**
 * Jedyne miejsce ze stanem elementów tablicy. O każdym pamięta, co ma serwer i co zmieniłem ja, a serwer jeszcze tego nie
 * potwierdził. Na ekranie wygrywa moja zmiana, więc nie czeka na sieć, a po odrzuceniu wraca stan serwera.
 */
import { nachodza, otoczenie, type Obrys, type Punkt } from "./geometria";
import { obrysKawalka, type NumerKawalka } from "./kawalki";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";
import { SpisKawalkow } from "./spisKawalkow";

/** Jedna operacja z listy zmian opisanej w PROTOKOL.md serwera. */
export type Zmiana<Element = ElementTablicy> =
  | { operacja: "dodaj" | "zmien"; element: Element }
  | { operacja: "usun"; id: string };

/**
 * `dodaj` z samym `id` przywraca element, który usunąłem. `przesun` podaje nowe miejsce jego punktu początkowego, więc
 * jest krótkie i nie zmienia wyglądu.
 */
export type MojaZmiana =
  | Zmiana
  | { operacja: "dodaj"; id: string }
  | { operacja: "przesun"; id: string; x: number; y: number };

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
  /** Obszary, które trzeba narysować od nowa, bo coś się w nich zmieniło lub zniknęło. */
  zmienione: Obrys[];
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
  moje: { lista: Lista; zmiana: MojaZmiana; stan: Polozony | null }[];
}

/** Od tej liczby w górę idą kolejności moich nowych elementów, dopóki nie poda ich serwer. Jego liczby są dużo mniejsze. */
const NAD_WSZYSTKIM = 2 ** 52;

export class Elementy {
  /** Płótno, które rysuje zmiany. */
  poZmianie?: (doNarysowania: DoNarysowania) => void;

  private wpisy = new Map<string, Wpis>();
  /** Te same wpisy według miejsca. Każdy leży tam, gdzie go widać, i tam, gdzie ma go serwer. */
  private wKawalkach = new SpisKawalkow<Wpis>();
  private niepotwierdzone = new Set<Lista>();
  /**
   * Ostatni wygląd i miejsce elementów, które sam zmieniałem. Dzięki temu przywrócony widać od razu, także wtedy, gdy jego
   * kawałka nie ma już w pamięci.
   */
  private zapamietane = new Map<string, Polozony>();
  /** Zapomnianych po odejściu daleko tu nie ma, bo serwer nadal je ma. */
  private usunietePrzezInnych = new Set<string>();
  private najwyzszaZSerwera = -Infinity;
  private mojaNajwyzsza = NAD_WSZYSTKIM;

  /** Moja zmiana: widać ją od razu, a na odpowiedź serwera czeka do `zatwierdz` albo `wycofaj`. */
  wykonaj(lista: Lista) {
    this.niepotwierdzone.add(lista);
    this.popraw(lista.zmiany.map((zmiana) => [idZmiany(zmiana), (wpis) => {
      const przed = widoczny(wpis);
      const stan = this.poMojej(zmiana, przed);
      const doZapamietania = stan ?? przed;
      if (doZapamietania) this.zapamietane.set(idZmiany(zmiana), doZapamietania);
      wpis.moje.push({ lista, zmiana, stan });
    }]));
  }

  private poMojej(zmiana: MojaZmiana, przed: Polozony | null): Polozony | null {
    if (zmiana.operacja === "usun") return null;
    if (zmiana.operacja === "przesun") {
      const obecny = przed ?? this.zapamietane.get(zmiana.id);
      return obecny ? wMiejscu(obecny, zmiana) : null;
    }
    if ("id" in zmiana) return this.zapamietane.get(zmiana.id) ?? null;
    return poloz(zmiana.element, przed?.kolejnosc ?? ++this.mojaNajwyzsza);
  }

  /** Zmiany bez tych, których serwer na pewno nie wykona, bo ktoś usunął zmieniany element. */
  wykonalne(zmiany: MojaZmiana[]): MojaZmiana[] {
    return zmiany.filter((zmiana) => !zmieniaObecny(zmiana) || !this.usunietePrzezInnych.has(idZmiany(zmiana)));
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
    if (zmiana.operacja === "zmien") return { operacja: "zmien", element: przed.element };
    return { operacja: "przesun", id, x: przed.element.x, y: przed.element.y };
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
    for (const zmiana of zmiany) {
      if (zmiana.operacja === "usun") this.usunietePrzezInnych.add(zmiana.id);
      else this.usunietePrzezInnych.delete(zmiana.element.id);
    }
    this.popraw(zmiany.map((zmiana) => [idZmiany(zmiana), (wpis) => {
      wpis.zSerwera = zmiana.operacja === "usun" ? null : poloz(zmiana.element, zmiana.element.kolejnosc);
      przeniesNaNowyWyglad(wpis);
    }]));
  }

  /** To, co ma serwer w obszarze. Moich niepotwierdzonych zmian tu nie widać. */
  zSerwera(obszar: Obrys): Polozony[] {
    return stanySerwera(this.wKawalkach.wPoblizu(obszar)).filter(({ obrys }) => nachodza(obrys, obszar));
  }

  /** To, co ma serwer, a nie leży w żadnym z podanych kawałków. */
  zSerweraPoza(kawalki: NumerKawalka[]): Polozony[] {
    const obrysy = kawalki.map(obrysKawalka);
    return stanySerwera(this.wKawalkach.poza(kawalki)).filter(
      ({ obrys }) => !obrysy.some((kawalek) => nachodza(obrys, kawalek)),
    );
  }

  /** Usuwa z pamięci podane stany z serwera, oprócz tych, które zastąpił już nowszy. Moich niepotwierdzonych zmian nie rusza. */
  zapomnij(stany: Polozony[]) {
    const aktualne = stany.filter((stan) => this.wpisy.get(stan.element.id)?.zSerwera === stan);
    this.popraw(aktualne.map(({ element }) => [element.id, (wpis) => {
      wpis.zSerwera = null;
    }]));
  }

  /** Element w miejscu, w którym go widać. Null, gdy go nie ma. */
  znajdz(id: string): Polozony | null {
    const wpis = this.wpisy.get(id);
    return wpis ? widoczny(wpis) : null;
  }

  /** Od najniższego do najwyższego. */
  wObszarze(obszar: Obrys): ElementTablicy[] {
    return this.polozoneW(obszar).map(({ element }) => element);
  }

  /** To samo co `wObszarze`, razem z miejscami. */
  polozoneW(obszar: Obrys): Polozony[] {
    const wynik: Polozony[] = [];
    for (const wpis of this.wKawalkach.wPoblizu(obszar)) {
      const polozony = widoczny(wpis);
      if (polozony && nachodza(polozony.obrys, obszar)) wynik.push(polozony);
    }
    return wynik.sort(odNajnizszego);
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
      miejsca(wpis).forEach((obrys) => this.wKawalkach.usun(wpis, obrys));
      poprawka(wpis);
      miejsca(wpis).forEach((obrys) => this.wKawalkach.dodaj(wpis, obrys));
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
      this.poZmianie?.({ nowe, zmienione });
    }
  }

  /** Czy ten sam element trafił pod coś, nad czym dotąd leżał. */
  private schodziPodInny(przed: Polozony, po: Polozony): boolean {
    if (po.kolejnosc >= przed.kolejnosc) return false;
    return [...this.wKawalkach.wPoblizu(po.obrys)].some((wpis) => {
      const inny = widoczny(wpis);
      return inny && inny.kolejnosc > po.kolejnosc && inny.kolejnosc < przed.kolejnosc && nachodza(inny.obrys, po.obrys);
    });
  }

  private naWierzchu({ kolejnosc }: Polozony): boolean {
    if (kolejnosc === this.mojaNajwyzsza) return true;
    return this.niepotwierdzone.size === 0 && kolejnosc > this.najwyzszaZSerwera;
  }
}

export function odNajnizszego(a: Polozony, b: Polozony): number {
  return a.kolejnosc - b.kolejnosc;
}

/** Czy zmiana dotyczy elementu, który musi być na tablicy. */
export function zmieniaObecny({ operacja }: MojaZmiana): boolean {
  return operacja === "zmien" || operacja === "przesun";
}

function idZmiany(zmiana: MojaZmiana): string {
  return "id" in zmiana ? zmiana.id : zmiana.element.id;
}

function poloz(element: ElementTablicy, kolejnosc: number): Polozony {
  return { element, obrys: rodzajElementu(element).obrys(element), kolejnosc };
}

function wMiejscu({ element, kolejnosc }: Polozony, { x, y }: Punkt): Polozony {
  return poloz(rodzajElementu(element).przesun(element, x - element.x, y - element.y), kolejnosc);
}

/** Serwer zapisze moje przesunięcie po cudzej zmianie i ruszy samo położenie, więc element zachowa wygląd z tej zmiany. */
function przeniesNaNowyWyglad({ zSerwera, moje }: Wpis) {
  let podSpodem = zSerwera;
  for (const moja of moje) {
    if (moja.zmiana.operacja === "przesun" && moja.stan && podSpodem) moja.stan = wMiejscu(podSpodem, moja.zmiana);
    podSpodem = moja.stan;
  }
}

function stanySerwera(wpisy: Set<Wpis>): Polozony[] {
  return [...wpisy].flatMap(({ zSerwera }) => zSerwera ?? []);
}

function miejsca(wpis: Wpis): Obrys[] {
  return [wpis.zSerwera, widoczny(wpis)].flatMap((stan) => stan?.obrys ?? []);
}

function widoczny({ zSerwera, moje }: Wpis): Polozony | null {
  return moje.length > 0 ? moje[moje.length - 1].stan : zSerwera;
}
