/** Kursory na żywo: wysyłanie mojego miejsca i pamięć o tym, czyje cudze kursory widać i jak długo. */
import type { Punkt } from "../tablica/geometria";
import type { CudzyKursor } from "../tablica/kursory";
import { najwyzejCo } from "./odstep";
import type { Obecny } from "./protokol";

// Rzadziej niż kreska: razem z innymi wiadomościami kursor co 50 ms doszedłby do limitu serwera.
const ODSTEP = 100;
const ZNIKA_PO = 10_000;

export interface EkranKursorow {
  pokaz(kursor: CudzyKursor): void;
  schowaj(karta: number): void;
}

/** Zwraca funkcję, która dostaje miejsce wskaźnika po każdym jego ruchu. To samo miejsce nie idzie drugi raz. */
export function wysylanieKursora(wyslij: (miejsce: Punkt) => void): (miejsce: Punkt) => void {
  let ostatnie: Punkt;
  let wyslane: Punkt | undefined;

  const wyslijOstatnie = najwyzejCo(ODSTEP, () => {
    if (ostatnie.x === wyslane?.x && ostatnie.y === wyslane.y) return;
    wyslane = ostatnie;
    wyslij(ostatnie);
  });

  return (miejsce) => {
    ostatnie = miejsce;
    wyslijOstatnie();
  };
}

export class CudzeKursory {
  /** Karty innych osób, które są na tablicy. */
  private obecni = new Map<number, Obecny>();
  /** Widoczne kursory: kiedy który zniknie, według numeru karty. */
  private znikniecia = new Map<number, ReturnType<typeof setTimeout>>();
  private readonly mojNick: string;
  private readonly ekran: EkranKursorow;

  constructor(mojNick: string, ekran: EkranKursorow) {
    this.mojNick = mojNick;
    this.ekran = ekran;
  }

  przesun(karta: number, { x, y }: Punkt) {
    const osoba = this.obecni.get(karta);
    if (!osoba) return;
    clearTimeout(this.znikniecia.get(karta));
    this.znikniecia.set(karta, setTimeout(() => this.schowaj(karta), ZNIKA_PO));
    this.ekran.pokaz({ karta, x, y, nick: osoba.nick, kolor: osoba.kolor });
  }

  /** Przyjmuje listę kart na tablicy i chowa kursory tych, których już na niej nie ma. Moich innych kart nie pokazujemy. */
  zostawTylko(karty: Obecny[]) {
    this.obecni = new Map(karty.filter(({ nick }) => nick !== this.mojNick).map((obecny) => [obecny.karta, obecny]));
    [...this.znikniecia.keys()].filter((karta) => !this.obecni.has(karta)).forEach((karta) => this.schowaj(karta));
  }

  private schowaj(karta: number) {
    clearTimeout(this.znikniecia.get(karta));
    this.znikniecia.delete(karta);
    this.ekran.schowaj(karta);
  }
}
