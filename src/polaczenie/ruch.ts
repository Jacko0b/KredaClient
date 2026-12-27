/** Kreski, które ktoś jeszcze rysuje: wysyłanie mojej po kawałku i składanie cudzych z takich kawałków. */
import { suma, type Obrys, type Punkt } from "../tablica/geometria";
import { NAJWIECEJ_PUNKTOW_KARTY } from "../tablica/limity";
import { NAJWIECEJ_PUNKTOW } from "../tablica/narzedzia/prowadzenieKreski";
import type { ElementTablicy } from "../tablica/rodzaje";
import {
  kreska,
  kreskaZPunktow,
  punktyKreski,
  zmiennaKoncowka,
  type Kreska,
  type PunktKreski,
} from "../tablica/rodzaje/kreska";
import { najwyzejCo } from "./odstep";
import type { CzescKreski } from "./protokol";

const ODSTEP = 50;
/** Zabezpieczenie: wiadomość `porzuc` mogła przepaść razem z ruchem na żywo, a gotowa kreska może nie powstać. */
const PORZUCONA_PO = 10_000;
/** Tyle najwyżej kresek jednej karty pokazujemy na żywo. Gotowa i tak przychodzi w całości. */
export const NAJWIECEJ_KRESEK_KARTY = 10;

interface CudzaKreska {
  karta: number;
  /** Następne części dopisują się do niej na miejscu, bo kopiowanie całej przy każdej zwalniałoby długie kreski. */
  rysowana: Kreska;
  /** Ostatnie punkty, przy których następna część coś zmieni. */
  koncowka: PunktKreski[];
  obrys: Obrys;
  koniec: ReturnType<typeof setTimeout>;
}

/** Zwraca funkcję, która dostaje moją rysowaną kreskę po każdym ruchu, a na końcu `undefined`. */
export function wysylanieKreski(wyslij: (czesc: CzescKreski) => void): (rysowana?: Kreska) => void {
  let rysowana: Kreska | undefined;
  /** Ile przesunięć już poszło i gdzie kończy się ostatnie, a null, gdy nie poszedł nawet początek. */
  let wyslane: { ile: number; koniec: Punkt } | null = null;

  const wyslijReszte = najwyzejCo(ODSTEP, () => {
    if (!rysowana || wyslane?.ile === rysowana.przesuniecia.length) return;
    const { id, kolor, grubosc, krycie } = rysowana;
    const { ile, koniec } = wyslane ?? { ile: 0, koniec: rysowana };
    const przesuniecia = rysowana.przesuniecia.slice(ile, ile + NAJWIECEJ_PUNKTOW);
    const { x, y } = koniec;
    wyslij({ id, x, y, przesuniecia, kolor, grubosc, krycie });
    wyslane = { ile: ile + przesuniecia.length, koniec: punktyKreski({ x, y, przesuniecia }).at(-1)! };
    wyslijReszte();
  });

  return (nowa) => {
    if (nowa?.id !== rysowana?.id) wyslane = null;
    rysowana = nowa;
    if (nowa) wyslijReszte();
  };
}

export class RuchInnych {
  private kreski = new Map<string, CudzaKreska>();
  private readonly pokaz: (elementy: ElementTablicy[], zmieniony: Obrys) => void;

  /** `pokaz` dostaje wszystkie rysowane kreski i obszar, w którym coś się zmieniło. */
  constructor(pokaz: (elementy: ElementTablicy[], zmieniony: Obrys) => void) {
    this.pokaz = pokaz;
  }

  dopisz(karta: number, { id, x, y, przesuniecia, kolor, grubosc, krycie }: CzescKreski) {
    const poprzednia = this.kreski.get(id);
    if (poprzednia && poprzednia.karta !== karta) return;
    if (poprzednia) {
      clearTimeout(poprzednia.koniec);
      poprzednia.koniec = this.odliczPorzucenie(id);
    }
    const przyslana: Kreska = { id, rodzaj: "kreska", x, y, przesuniecia, kolor, grubosc, krycie };
    const czesc = poprzednia ? dalszyCiag(poprzednia.koncowka.at(-1)!, przyslana) : przyslana;
    if (!this.miesciSie(karta, czesc)) return;

    const punkty = poprzednia ? [...poprzednia.koncowka, ...punktyKreski(czesc).slice(1)] : punktyKreski(czesc);
    const obrys = kreska.obrys(kreskaZPunktow(id, czesc, punkty));
    const koncowka = zmiennaKoncowka(punkty);
    if (poprzednia) {
      poprzednia.rysowana.przesuniecia.push(...czesc.przesuniecia);
      poprzednia.koncowka = koncowka;
      poprzednia.obrys = suma(poprzednia.obrys, obrys);
    } else {
      const rysowana = { ...czesc, przesuniecia: [...czesc.przesuniecia] };
      this.kreski.set(id, { karta, rysowana, koncowka, obrys, koniec: this.odliczPorzucenie(id) });
    }
    this.odswiez(obrys);
  }

  /** Autor zrezygnował z kreski. Cudzej nie może tak usunąć. */
  porzuc(karta: number, id: string) {
    if (this.kreski.get(id)?.karta === karta) this.usun([id]);
  }

  /** Usuwa kreski, które są już gotowe albo porzucone. Pozostałych identyfikatorów może nie znać. */
  usun(identyfikatory: string[]) {
    const usuniete: Obrys[] = [];
    for (const id of identyfikatory) {
      const wpis = this.kreski.get(id);
      if (!wpis) continue;
      clearTimeout(wpis.koniec);
      this.kreski.delete(id);
      usuniete.push(wpis.obrys);
    }
    if (usuniete.length > 0) this.odswiez(usuniete.reduce(suma));
  }

  /** Usuwa kreski kart, których już nie ma na tablicy. */
  zostawTylko(karty: number[]) {
    this.usun([...this.kreski].filter(([, { karta }]) => !karty.includes(karta)).map(([id]) => id));
  }

  private odliczPorzucenie(id: string) {
    return setTimeout(() => this.usun([id]), PORZUCONA_PO);
  }

  private miesciSie(karta: number, { id, przesuniecia }: Kreska): boolean {
    const kreskiKarty = [...this.kreski.values()].filter((wpis) => wpis.karta === karta);
    if (!this.kreski.has(id) && kreskiKarty.length >= NAJWIECEJ_KRESEK_KARTY) return false;
    const punkty = kreskiKarty.reduce((ile, { rysowana }) => ile + rysowana.przesuniecia.length, 0);
    return punkty + przesuniecia.length <= NAJWIECEJ_PUNKTOW_KARTY;
  }

  private odswiez(zmieniony: Obrys) {
    this.pokaz([...this.kreski.values()].map(({ rysowana }) => rysowana), zmieniony);
  }
}

/**
 * Część zwykle zaczyna się w ostatnim znanym punkcie. Nie wolno go powtórzyć, bo linia miałaby tam załamanie. Gdy
 * poprzednia część po drodze przepadła, dalszy ciąg łączy z początkiem prosta linia. Początek części nie niesie nacisku,
 * więc dostaje ostatni znany: bez niego linia pena miałaby tam pełną grubość.
 */
function dalszyCiag({ x, y, nacisk }: PunktKreski, czesc: Kreska): Kreska {
  if (x === czesc.x && y === czesc.y) return czesc;
  const [poczatek, ...reszta] = punktyKreski(czesc);
  return kreskaZPunktow(czesc.id, czesc, [{ x, y }, { ...poczatek, nacisk }, ...reszta]);
}
