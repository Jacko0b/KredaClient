/** Kreski, które ktoś jeszcze rysuje: wysyłanie mojej po kawałku i składanie cudzych z takich kawałków. */
import { suma, type Obrys, type Punkt } from "../tablica/geometria";
import { NAJWIECEJ_PUNKTOW } from "../tablica/narzedzia/olowek";
import type { ElementTablicy } from "../tablica/rodzaje";
import { kreska, kreskaZPunktow, punktyKreski, type Kreska } from "../tablica/rodzaje/kreska";
import { najwyzejCo } from "./odstep";
import type { CzescKreski } from "./protokol";

const ODSTEP = 50;
/** Autor mógł przerwać kreskę, a protokół nie ma na to wiadomości. */
const PORZUCONA_PO = 10_000;

/** Zwraca funkcję, która dostaje moją rysowaną kreskę po każdym ruchu, a na końcu `undefined`. */
export function wysylanieKreski(wyslij: (czesc: CzescKreski) => void): (rysowana?: Kreska) => void {
  let rysowana: Kreska | undefined;
  let wyslane: number | null = null; // ile przesunięć już poszło, a null, gdy nie poszedł nawet początek

  const wyslijReszte = najwyzejCo(ODSTEP, () => {
    if (!rysowana || wyslane === rysowana.przesuniecia.length) return;
    const { id, kolor, grubosc, krycie } = rysowana;
    const od = wyslane ?? 0;
    const przesuniecia = rysowana.przesuniecia.slice(od, od + NAJWIECEJ_PUNKTOW);
    const { x, y } = punktyKreski(rysowana)[od];
    wyslij({ id, x, y, przesuniecia, kolor, grubosc, krycie });
    wyslane = od + przesuniecia.length;
    wyslijReszte();
  });

  return (nowa) => {
    if (nowa?.id !== rysowana?.id) wyslane = null;
    rysowana = nowa;
    if (nowa) wyslijReszte();
  };
}

export class RuchInnych {
  private kreski = new Map<string, { karta: number; rysowana: Kreska; koniec: ReturnType<typeof setTimeout> }>();
  private readonly pokaz: (elementy: ElementTablicy[], zmieniony: Obrys) => void;

  /** `pokaz` dostaje wszystkie rysowane kreski i obszar, w którym coś się zmieniło. */
  constructor(pokaz: (elementy: ElementTablicy[], zmieniony: Obrys) => void) {
    this.pokaz = pokaz;
  }

  dopisz(karta: number, { id, x, y, przesuniecia, kolor, grubosc, krycie }: CzescKreski) {
    let czesc: Kreska = { id, rodzaj: "kreska", x, y, przesuniecia, kolor, grubosc, krycie };
    let rysowana = czesc;
    const poprzednia = this.kreski.get(id);
    if (poprzednia) {
      clearTimeout(poprzednia.koniec);
      const punkty = punktyKreski(poprzednia.rysowana);
      czesc = zaczynajacaSieW(punkty[punkty.length - 1], czesc);
      rysowana = { ...poprzednia.rysowana, przesuniecia: [...poprzednia.rysowana.przesuniecia, ...czesc.przesuniecia] };
    }
    this.kreski.set(id, { karta, rysowana, koniec: setTimeout(() => this.usun([id]), PORZUCONA_PO) });
    this.odswiez(kreska.obrys(czesc));
  }

  /** Usuwa kreski, które są już gotowe albo porzucone. Pozostałych identyfikatorów może nie znać. */
  usun(identyfikatory: string[]) {
    const usuniete: Obrys[] = [];
    for (const id of identyfikatory) {
      const wpis = this.kreski.get(id);
      if (!wpis) continue;
      clearTimeout(wpis.koniec);
      this.kreski.delete(id);
      usuniete.push(kreska.obrys(wpis.rysowana));
    }
    if (usuniete.length > 0) this.odswiez(usuniete.reduce(suma));
  }

  /** Usuwa kreski kart, których już nie ma na tablicy. */
  zostawTylko(karty: number[]) {
    this.usun([...this.kreski].filter(([, { karta }]) => !karty.includes(karta)).map(([id]) => id));
  }

  private odswiez(zmieniony: Obrys) {
    this.pokaz([...this.kreski.values()].map(({ rysowana }) => rysowana), zmieniony);
  }
}

/** Zwykle to ten sam punkt. Gdy jednak poprzednia część po drodze przepadła, dalszy ciąg łączy z początkiem prosta linia. */
function zaczynajacaSieW({ x, y }: Punkt, czesc: Kreska): Kreska {
  return kreskaZPunktow(czesc.id, czesc, [{ x, y, nacisk: czesc.przesuniecia[0]?.[2] }, ...punktyKreski(czesc)]);
}
