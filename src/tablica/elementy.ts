/**
 * Jedyne miejsce ze stanem elementów tablicy. O każdym pamięta, co ma serwer i co zmieniłem ja, a serwer jeszcze tego nie
 * potwierdził. Na ekranie wygrywa moja zmiana, więc nie czeka na sieć, a po odrzuceniu wraca stan serwera. Strzałki
 * przypięte do elementów, które ruszyłem, do potwierdzenia idą za nimi tutaj, a potem przesuwa je serwer.
 */
import { nachodza, otoczenie, type Obrys, type Punkt } from "./geometria";
import { obrysKawalka, type NumerKawalka } from "./kawalki";
import { dociagniety } from "./przypiecia";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";
import { SpisKawalkow } from "./spisKawalkow";
import { SpisPrzypiec } from "./spisPrzypiec";

/** Jedna operacja z listy zmian opisanej w PROTOKOL.md serwera. */
export type Zmiana<Element = ElementTablicy> =
  | { operacja: "dodaj" | "zmien"; element: Element }
  | { operacja: "usun"; id: string };

/**
 * Krótkie zmiany z samym `id`, które nie ruszają wyglądu. `dodaj` przywraca element, który usunąłem, `przesun` podaje nowe
 * miejsce jego punktu początkowego, a `cofnijKolejnosc` oddaje mu miejsce w kolejności sprzed listy o identyfikatorze `lista`.
 */
export type MojaZmiana =
  | Zmiana
  | { operacja: "dodaj"; id: string }
  | { operacja: "przesun"; id: string; x: number; y: number }
  | { operacja: "naWierzch" | "podSpod"; id: string }
  | { operacja: "cofnijKolejnosc"; id: string; lista: string };

/** Zmiany, które zapisują się w całości albo wcale. */
export interface Lista {
  id: string;
  zmiany: MojaZmiana[];
}

/** `kolejnosc` mówi, co leży wyżej, a `wersja`, po której liście element jest taki. Ustala je serwer. */
export type ElementZSerwera = ElementTablicy & { kolejnosc: number; wersja: number };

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

/** Moja zmiana jednego elementu, na którą serwer jeszcze nie odpowiedział. */
interface Moja {
  lista: Lista;
  zmiana: MojaZmiana;
  /** Późniejsza lista ma większy. */
  numerListy: number;
  /** Miejsce w kolejności, jeśli ta zmiana daje elementowi nowe. Prawdziwe poda dopiero serwer. */
  tymczasowe: number;
  /** Element po tej zmianie. */
  stan: Polozony | null;
}

/** `null` w miejscu elementu znaczy, że go nie ma. */
interface Wpis {
  zSerwera: Polozony | null;
  /** Wersja ostatniego stanu, który przysłał serwer. */
  wersja: number;
  /** Od najstarszej. */
  moje: Moja[];
  /** To, co widać: ostatnia moja zmiana albo stan z serwera, z końcami na celach, które ruszyłem. */
  widoczny: Polozony | null;
}

/** Dalej od zera niż wszystkie miejsca z serwera leżą tymczasowe: dodatnie nad nimi, a ujemne pod nimi. */
const POZA_MIEJSCAMI_SERWERA = 2 ** 52;

export class Elementy {
  /** Płótno, które rysuje zmiany. */
  poZmianie?: (doNarysowania: DoNarysowania) => void;

  private wpisy = new Map<string, Wpis>();
  /** Te same wpisy według miejsca. Każdy leży tam, gdzie go widać, i tam, gdzie ma go serwer. */
  private wKawalkach = new SpisKawalkow<Wpis>();
  private przypiecia = new SpisPrzypiec();
  private niepotwierdzone = new Set<Lista>();
  private ostatniNumerListy = 0;
  /**
   * Ostatni stan z serwera tych elementów, które sam zmieniałem, bez moich niepotwierdzonych zmian. Zostaje po usunięciu
   * i po odejściu daleko, więc przywrócony element widać od razu.
   */
  private zapamietane = new Map<string, Polozony>();
  /** Zapomnianych po odejściu daleko tu nie ma, bo serwer nadal je ma. */
  private usunietePrzezInnych = new Set<string>();
  /**
   * Miejsca w kolejności sprzed moich list, które ją zmieniły. Kluczem jest `kluczMiejsca`. Służą tylko do pokazania
   * cofnięcia, zanim serwer poda prawdziwe miejsce. Gdy potwierdzenie listy przepadło razem z połączeniem, kawałek przynosi
   * miejsce już po niej, więc do odpowiedzi serwera cofnięcia nie widać.
   */
  private dawneMiejsca = new Map<string, number>();
  private najwyzszaZSerwera = -Infinity;
  private mojaNajwyzsza = POZA_MIEJSCAMI_SERWERA;
  private mojaNajnizsza = -POZA_MIEJSCAMI_SERWERA;

  /** Moja zmiana: widać ją od razu, a na odpowiedź serwera czeka do `zatwierdz` albo `wycofaj`. */
  wykonaj(lista: Lista) {
    this.niepotwierdzone.add(lista);
    const numerListy = ++this.ostatniNumerListy;
    this.popraw(lista.zmiany.map((zmiana) => [idZmiany(zmiana), (wpis) => {
      const tymczasowe = zmiana.operacja === "podSpod" ? --this.mojaNajnizsza : ++this.mojaNajwyzsza;
      wpis.moje.push({ lista, zmiana, numerListy, tymczasowe, stan: null });
    }]));
  }

  /**
   * Nakłada moje zmiany od nowa na to, co ma serwer, bo zapisze je po cudzych: przesunięcie zachowa cudzy wygląd,
   * a przywrócenie kolejność, którą serwer podał dopiero teraz.
   */
  private przelicz(id: string, wpis: Wpis) {
    if (wpis.zSerwera && (wpis.moje.length > 0 || this.zapamietane.has(id))) this.zapamietane.set(id, wpis.zSerwera);
    let ostatni = this.zapamietane.get(id);
    let jest = wpis.zSerwera !== null;
    for (const moja of wpis.moje) {
      if (ostatni) {
        ostatni = this.zaMoimiCelami(ostatni, moja.numerListy);
        this.zapamietajMiejsce(moja, ostatni);
      }
      moja.stan = this.poMojej(moja, ostatni, jest);
      ostatni = moja.stan ?? ostatni;
      jest = moja.stan !== null;
    }
    const surowy = bezDociagania(wpis);
    wpis.widoczny = surowy && this.zaMoimiCelami(surowy, Infinity);
  }

  /** Strzałka z końcami tam, gdzie dopasowałby je serwer po moich listach wcześniejszych niż podana. */
  private zaMoimiCelami(polozony: Polozony, przedLista: number): Polozony {
    const element = dociagniety(polozony.element, (id) => this.mojCel(id, przedLista));
    return element === polozony.element ? polozony : poloz(element, polozony.kolejnosc);
  }

  /**
   * Null, gdy celu już nie ma. Undefined, gdy go nie ruszałem: strzałka z serwera jest wtedy dopasowana, a zapamiętany cel, na
   * który nie patrzę, może być nieaktualny.
   */
  private mojCel(id: string, przedLista: number): ElementTablicy | null | undefined {
    const moja = this.wpisy.get(id)?.moje.filter(({ numerListy }) => numerListy < przedLista).pop();
    if (moja) return moja.stan?.element ?? null;
    return this.usunietePrzezInnych.has(id) ? null : undefined;
  }

  private zapamietajMiejsce({ lista, zmiana }: Moja, { kolejnosc }: Polozony) {
    if (zmieniaKolejnosc(zmiana)) this.dawneMiejsca.set(kluczMiejsca(lista.id, idZmiany(zmiana)), kolejnosc);
  }

  /** `ostatni` to stan elementu przed zmianą, a gdy go nie `jest`, stan sprzed usunięcia albo odejścia daleko. */
  private poMojej({ zmiana, tymczasowe }: Moja, ostatni: Polozony | undefined, jest: boolean): Polozony | null {
    if (zmiana.operacja === "usun") return null;
    if ("element" in zmiana) return poloz(zmiana.element, ostatni?.kolejnosc ?? tymczasowe);
    if (!ostatni) return null;
    if (zmiana.operacja === "dodaj") return ostatni;
    if (!jest && this.usunietePrzezInnych.has(zmiana.id)) return null;
    if (zmiana.operacja === "przesun") return wMiejscu(ostatni, zmiana);
    if (zmiana.operacja !== "cofnijKolejnosc") return { ...ostatni, kolejnosc: tymczasowe };
    return { ...ostatni, kolejnosc: this.dawneMiejsca.get(kluczMiejsca(zmiana.lista, zmiana.id)) ?? ostatni.kolejnosc };
  }

  /** Zmiany bez tych, których serwer na pewno nie wykona, bo zmieniany element ktoś usunął albo jego dodanie zostało odrzucone. */
  wykonalne(zmiany: MojaZmiana[]): MojaZmiana[] {
    return zmiany.filter((zmiana) => {
      const id = idZmiany(zmiana);
      return !zmieniaObecny(zmiana) || (this.ostatniZnany(id) && !this.usunietePrzezInnych.has(id));
    });
  }

  /** Zmiany, które wykonane zaraz po podanej liście przywrócą obecny stan. */
  odwroc(lista: Lista): MojaZmiana[] {
    return lista.zmiany.map((zmiana) => this.odwrotna(zmiana, lista.id)).reverse();
  }

  private odwrotna(zmiana: MojaZmiana, lista: string): MojaZmiana {
    const id = idZmiany(zmiana);
    if (zmiana.operacja === "dodaj") return { operacja: "usun", id };
    if (zmiana.operacja === "usun") return { operacja: "dodaj", id };
    if (zmieniaKolejnosc(zmiana)) return { operacja: "cofnijKolejnosc", id, lista };
    const przed = this.ostatniZnany(id)!; // zmieniam to, co widzę albo już zmieniałem
    if (zmiana.operacja === "zmien") return { operacja: "zmien", element: przed.element };
    return { operacja: "przesun", id, x: przed.element.x, y: przed.element.y };
  }

  private ostatniZnany(id: string): Polozony | undefined {
    return this.znajdz(id) ?? this.zapamietane.get(id);
  }

  /**
   * Serwer zapisał moją listę jako podaną wersję tablicy i podał miejsca w kolejności tych jej elementów, które zmienił i które
   * są na tablicy. Strzałkę, którą sam dopasował do celu, przysłał wcześniej w tej samej wersji, więc ta zostaje.
   */
  zatwierdz(lista: Lista, kolejnosc: Record<string, number>, wersja: number) {
    this.zdejmij(lista, (wpis, id, stan) => {
      if (!stan) {
        wpis.zSerwera = null;
      } else if (id in kolejnosc && wpis.wersja < wersja) {
        wpis.zSerwera = { ...stan, kolejnosc: kolejnosc[id] };
        this.zapamietane.set(id, wpis.zSerwera);
      }
    });
  }

  /**
   * Serwer zapisał moją listę wcześniej, więc nie wiadomo, co się z jej elementami potem stało. Prawdę mają wczytane już
   * kawałki, a stan z listy zostaje w pamięci tylko dla elementów, których w nich nie ma.
   */
  zatwierdzBezKolejnosci(lista: Lista) {
    this.zdejmij(lista, (_, id, stan) => {
      if (stan) this.zapamietane.set(id, stan);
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
      if (zmiana.operacja === "usun") {
        wpis.zSerwera = null;
        return;
      }
      wpis.zSerwera = poloz(zmiana.element, zmiana.element.kolejnosc);
      wpis.wersja = zmiana.element.wersja;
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
    return this.wpisy.get(id)?.widoczny ?? null;
  }

  /** Strzałki przypięte do któregokolwiek z podanych elementów, w miejscach, w których je widać. */
  przypieteDo(cele: string[]): Polozony[] {
    return [...this.przypiecia.przypieteDo(cele)].flatMap((id) => this.znajdz(id) ?? []);
  }

  /** Od najniższego do najwyższego. */
  wObszarze(obszar: Obrys): ElementTablicy[] {
    return this.polozoneW(obszar).map(({ element }) => element);
  }

  /** To samo co `wObszarze`, razem z miejscami. */
  polozoneW(obszar: Obrys): Polozony[] {
    const wynik: Polozony[] = [];
    for (const { widoczny } of this.wKawalkach.wPoblizu(obszar)) {
      if (widoczny && nachodza(widoczny.obrys, obszar)) wynik.push(widoczny);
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
    const doNarysowania: DoNarysowania = { nowe: new Set(), zmienione: [] };
    for (const [id, poprawka] of poprawki) this.poprawWpis(id, doNarysowania, poprawka);
    // Dopiero po wszystkich, bo cel mógł być na liście za swoją strzałką.
    this.przypiecia.przypieteDo(poprawki.map(([id]) => id)).forEach((id) => this.poprawWpis(id, doNarysowania));
    if (doNarysowania.nowe.size > 0 || doNarysowania.zmienione.length > 0) {
      this.poZmianie?.(doNarysowania);
    }
  }

  /** Bez poprawki tylko przelicza wpis, bo zmienił się cel jego strzałki. To, co trzeba narysować, dopisuje do podanego. */
  private poprawWpis(id: string, { nowe, zmienione }: DoNarysowania, poprawka?: (wpis: Wpis) => void) {
    const znany = this.wpisy.get(id);
    const wpis = znany ?? { zSerwera: null, wersja: 0, moje: [], widoczny: null };
    const przed = wpis.widoczny;
    this.wypisz(wpis);
    poprawka?.(wpis);
    this.przelicz(id, wpis);
    this.wpisz(wpis);
    const po = wpis.widoczny;
    if (wpis.zSerwera || wpis.moje.length > 0) this.wpisy.set(id, wpis);
    else this.wpisy.delete(id);

    if (przed?.element !== po?.element) {
      if (przed) zmienione.push(przed.obrys);
      // Znany, choć niewidoczny, to usunięty przed chwilą: wraca na swoje miejsce, które może być pod innymi.
      if (po && !znany && this.naWierzchu(po)) nowe.add(po.element);
      else if (po) zmienione.push(po.obrys);
    } else if (przed && po && this.mijaInny(przed, po)) {
      zmienione.push(po.obrys);
    }
    if (wpis.zSerwera) this.najwyzszaZSerwera = Math.max(this.najwyzszaZSerwera, wpis.zSerwera.kolejnosc);
  }

  /** Dodaje wpis do spisów kawałków i przypięć. Przed każdą zmianą wpisu trzeba go z nich wypisać. */
  private wpisz(wpis: Wpis) {
    miejsca(wpis).forEach((obrys) => this.wKawalkach.dodaj(wpis, obrys));
    const stan = bezDociagania(wpis);
    if (stan) this.przypiecia.dodaj(stan.element);
  }

  private wypisz(wpis: Wpis) {
    miejsca(wpis).forEach((obrys) => this.wKawalkach.usun(wpis, obrys));
    const stan = bezDociagania(wpis);
    if (stan) this.przypiecia.usun(stan.element);
  }

  /** Czy ten sam element trafił pod coś, nad czym dotąd leżał, albo nad coś, pod czym leżał. */
  private mijaInny(przed: Polozony, po: Polozony): boolean {
    if (przed.kolejnosc === po.kolejnosc) return false;
    const [nizej, wyzej] = [przed, po].sort(odNajnizszego);
    return [...this.wKawalkach.wPoblizu(po.obrys)].some(
      ({ widoczny: inny }) =>
        inny && inny.kolejnosc > nizej.kolejnosc && inny.kolejnosc < wyzej.kolejnosc && nachodza(inny.obrys, po.obrys),
    );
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
export function zmieniaObecny(zmiana: MojaZmiana): boolean {
  return zmiana.operacja === "zmien" || zmiana.operacja === "przesun" || zmieniaKolejnosc(zmiana);
}

function zmieniaKolejnosc({ operacja }: MojaZmiana): boolean {
  return operacja === "naWierzch" || operacja === "podSpod" || operacja === "cofnijKolejnosc";
}

function kluczMiejsca(lista: string, element: string): string {
  return `${lista} ${element}`;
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

function stanySerwera(wpisy: Set<Wpis>): Polozony[] {
  return [...wpisy].flatMap(({ zSerwera }) => zSerwera ?? []);
}

function miejsca(wpis: Wpis): Obrys[] {
  return [wpis.zSerwera, wpis.widoczny].flatMap((stan) => stan?.obrys ?? []);
}

/** Ostatni stan, w którym końce strzałki jeszcze nie idą za celami. */
function bezDociagania({ zSerwera, moje }: Wpis): Polozony | null {
  return moje.length > 0 ? moje[moje.length - 1].stan : zSerwera;
}
