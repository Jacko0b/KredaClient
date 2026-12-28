/**
 * Przypięcia końców strzałek do obrysów innych elementów: gdzie koniec się przyciąga, jak idzie za celem i co się dzieje
 * z przypięciem, gdy strzałka trafia gdzie indziej niż jej cel. Położenie liczy tak samo jak serwer.
 */
import type { Polozony } from "./elementy";
import { odleglosc, type Punkt } from "./geometria";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";
import { KONCE, type Konce, type Przypiecia, type Przypiecie } from "./rodzaje/rodzaj";

/** Elementy trafione w punkcie, od najniższego, tak jak rozumie to `trafiony` rodzaju: wypełniony kształt także w środku. */
export type Trafione = (punkt: Punkt, promien: number) => ElementTablicy[];

/** Koniec strzałki: wolny albo przypięty w tym miejscu. */
export interface KoniecStrzalki {
  punkt: Punkt;
  przypiecie?: Przypiecie;
}

export interface Przyciaganie {
  trafione: Trafione;
  /** Z takiej odległości od linii celu koniec się przyciąga. */
  zasieg: number;
  /** Bliżej drugiego końca niż tyle koniec się nie przyciągnie. */
  najmniejszy: number;
}

/** Koniec w najbliższym miejscu najbliższego obrysu, a gdy żaden nie jest w zasięgu, wolny w podanym punkcie. */
export function przyciagniety(punkt: Punkt, drugiKoniec: Punkt, przyciaganie: Przyciaganie): KoniecStrzalki {
  const { trafione, zasieg, najmniejszy } = przyciaganie;
  let najblizszy: KoniecStrzalki = { punkt };
  let najblizej = Infinity;
  for (const element of trafione(punkt, zasieg)) {
    const { cel } = rodzajElementu(element);
    if (!cel?.przyObrysie(element, punkt, zasieg)) continue;
    const miejsce = cel.najblizszeMiejsce(element, punkt);
    const naObrysie = cel.punkt(element, miejsce);
    const droga = odleglosc(punkt, naObrysie);
    // Przy równej odległości wygrywa późniejszy, czyli leżący wyżej.
    if (droga > najblizej || odleglosc(naObrysie, drugiKoniec) < najmniejszy) continue;
    najblizej = droga;
    najblizszy = { punkt: naObrysie, przypiecie: { element: element.id, ...miejsce } };
  }
  return najblizszy;
}

/** Pusty obiekt, gdy element nie ma przypiętych końców. */
export function przypieciaElementu(element: ElementTablicy): Przypiecia {
  return rodzajElementu(element).konce?.przypiecia(element) ?? {};
}

export function celePrzypiec(element: ElementTablicy): string[] {
  const przypiecia = przypieciaElementu(element);
  return KONCE.flatMap((ktory) => przypiecia[ktory]?.element ?? []);
}

export function teSameCele(a: ElementTablicy, b: ElementTablicy): boolean {
  const [celeA, celeB] = [przypieciaElementu(a), przypieciaElementu(b)];
  return KONCE.every((ktory) => celeA[ktory]?.element === celeB[ktory]?.element);
}

/** Element, którego przypięcia wskazują inne cele. Koniec, który nie dostał nowego, jest wolny i zostaje w miejscu. */
export function zInnymiCelami(element: ElementTablicy, nowyCel: (cel: string) => string | undefined): ElementTablicy {
  return poprawiony(element, (koniec, { element: cel, x, y }) => {
    const nowy = nowyCel(cel);
    return { punkt: koniec, przypiecie: nowy === undefined ? undefined : { element: nowy, x, y } };
  });
}

/** Element, którego końce wolne w nowym stanie zachowują przypięcia z `przedtem` do celów wskazanych przez `zachowaj`. */
export function zZachowanymi(
  element: ElementTablicy, przedtem: ElementTablicy, zachowaj: (cel: string) => boolean,
): ElementTablicy {
  const { konce } = rodzajElementu(element);
  if (!konce) return element;
  const przypiecia = { ...konce.przypiecia(element) };
  const dawne = przypieciaElementu(przedtem);
  const zachowane = KONCE.filter((ktory) => !przypiecia[ktory] && dawne[ktory] && zachowaj(dawne[ktory].element));
  if (zachowane.length === 0) return element;
  for (const ktory of zachowane) przypiecia[ktory] = dawne[ktory];
  return konce.zmien(element, konce.podaj(element), przypiecia);
}

/**
 * Element z przypiętymi końcami na obrysach celów. Koniec, którego celu `znajdzCel` nie zwraca, zostaje w miejscu. Gdy cel
 * właśnie wrócił na tablicę, koniec, który ktoś w tym czasie od niego odsunął, jest wolny.
 */
export function dociagniety(
  element: ElementTablicy,
  znajdzCel: (id: string) => ElementTablicy | undefined,
  wrocil: (id: string) => boolean = () => false,
): ElementTablicy {
  return poprawiony(element, (koniec, przypiecie) => {
    const cel = znajdzCel(przypiecie.element);
    const naObrysie = cel && rodzajElementu(cel).cel?.punkt(cel, przypiecie);
    if (!naObrysie) return { punkt: koniec, przypiecie };
    if (wrocil(przypiecie.element) && odleglosc(koniec, naObrysie) > 0) return { punkt: koniec };
    return { punkt: naObrysie, przypiecie };
  });
}

/** Strzałki, których cele wyglądają teraz tak jak w `cele`. */
export function zaCelami(strzalki: Polozony[], cele: ElementTablicy[]): Polozony[] {
  const poId = new Map(cele.map((cel) => [cel.id, cel]));
  return strzalki.map((polozony) => zElementem(polozony, dociagniety(polozony.element, (id) => poId.get(id))));
}

/** Ten sam obiekt, gdy element się nie zmienił, więc nic nie rysuje się od nowa. */
export function zElementem(polozony: Polozony, element: ElementTablicy): Polozony {
  return element === polozony.element ? polozony : { ...polozony, element, obrys: rodzajElementu(element).obrys(element) };
}

/** Zmienia tylko przypięte końce. Gdy żaden się nie zmienił, zwraca ten sam obiekt, więc nic nie rysuje się od nowa. */
function poprawiony(element: ElementTablicy, popraw: (koniec: Punkt, przypiecie: Przypiecie) => KoniecStrzalki): ElementTablicy {
  const { konce } = rodzajElementu(element);
  if (!konce) return element;
  const przedtem = konce.przypiecia(element);
  const miejsca: Konce = konce.podaj(element);
  const przypiecia: Przypiecia = {};
  let zmieniony = false;
  for (const ktory of KONCE) {
    const przypiecie = przedtem[ktory];
    if (!przypiecie) continue;
    const nowy = popraw(miejsca[ktory], przypiecie);
    zmieniony ||= nowy.przypiecie?.element !== przypiecie.element || odleglosc(nowy.punkt, miejsca[ktory]) > 0;
    miejsca[ktory] = nowy.punkt;
    if (nowy.przypiecie) przypiecia[ktory] = nowy.przypiecie;
  }
  return zmieniony ? konce.zmien(element, miejsca, przypiecia) : element;
}
