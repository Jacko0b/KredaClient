/** Na co patrzą osoby na tablicy: wysyłanie mojego widoku i pamiętanie cudzych, żeby dało się do nich przejść i za nimi iść. */
import type { Obrys } from "../tablica/geometria";
import type { Ogladany } from "../tablica/widok";
import { najwyzejCo } from "./odstep";
import type { Obecny, WidokKarty } from "./protokol";

const ODSTEP = 100;
const NAJDAWNIEJ = 30 * 24 * 60 * 60 * 1000; // dawniejszego działania serwer nie przyjmuje

export function wysylanieWidoku(wyslij: (widok: Omit<WidokKarty, "za">) => void) {
  let widziany: Ogladany | undefined;
  // Zwykły zegar, bo `performance.now()` może stać, gdy komputer śpi, i dawne działanie wyglądałoby na świeże.
  let dzialanie = 0;

  const wyslijObecny = najwyzejCo(ODSTEP, () => {
    if (!widziany) return;
    const { x0, y0, x1, y1, przyblizenie } = widziany;
    wyslij({
      x: Math.round(x0),
      y: Math.round(y0),
      szerokosc: Math.max(1, Math.round(x1 - x0)),
      wysokosc: Math.max(1, Math.round(y1 - y0)),
      przyblizenie,
      temu: Math.min(NAJDAWNIEJ, Math.max(0, Date.now() - dzialanie)),
    });
  });

  return {
    /** Osoba coś zrobiła w tej karcie, na przykład zmieniła widok na `nowy`. */
    poDzialaniu(nowy = widziany) {
      widziany = nowy;
      dzialanie = Date.now();
      wyslijObecny();
    },
    /** Widok zmienił się na `nowy` bez udziału osoby, bo podąża za kimś innym. */
    poProwadzeniu(nowy: Ogladany) {
      widziany = nowy;
      wyslijObecny();
    },
    /** Wysyła ostatni widok, choć osoba nic nie zrobiła, na przykład po powrocie połączenia. */
    wyslijObecny,
  };
}

interface ZnanyWidok {
  obszar: Obrys;
  dzialanie: number;
  za?: number;
}

interface Karta {
  konto: number;
  /** Nie ma go, dopóki karta nie poda widoku. */
  widok?: ZnanyWidok;
}

export class WidokiInnych {
  /** Od karty, której widok przyszedł najdawniej. */
  private karty = new Map<number, Karta>();

  /** Zapomina karty, których nie ma na liście. */
  zastap(obecni: Obecny[]) {
    this.karty = new Map(obecni.map(({ karta, konto, widok }) => [karta, { konto, widok: widok && odczytaj(widok) }]));
  }

  zmien(karta: number, widok: WidokKarty) {
    const znana = this.karty.get(karta);
    if (!znana) return;
    this.karty.delete(karta); // wstawiona od nowa trafia na koniec
    this.karty.set(karta, { konto: znana.konto, widok: odczytaj(widok) });
  }

  obszarOsoby(konto: number): Obrys | undefined {
    return this.ostatniWidok(konto)?.obszar;
  }

  /**
   * Obszar, do którego prowadzi podążanie za osobą: jej własny albo tej, za którą ona idzie, i tak dalej. Nie ma go, gdy droga
   * wraca do mnie (`ja` to moje konto) albo do kogoś, kto już na niej był. Reguły opisuje PROTOKOL.md w „Podążaniu”.
   */
  obszarZrodla(konto: number, ja: number): Obrys | undefined {
    const naDrodze = new Set([ja, konto]);
    let widok = this.ostatniWidok(konto);
    while (widok?.za !== undefined) {
      if (naDrodze.has(widok.za)) return undefined;
      naDrodze.add(widok.za);
      const nastepny = this.ostatniWidok(widok.za);
      if (!nastepny) break; // tamtej osoby nie ma albo nie wiadomo, na co patrzy
      widok = nastepny;
    }
    return widok?.obszar;
  }

  /** Widok z tej karty osoby, w której ostatnio coś zrobiła. Przy równym czasie wygrywa ten, który przyszedł później. */
  private ostatniWidok(konto: number): ZnanyWidok | undefined {
    const widoki = [...this.karty.values()].flatMap((karta) => (karta.konto === konto && karta.widok ? [karta.widok] : []));
    return widoki.sort((a, b) => a.dzialanie - b.dzialanie).at(-1);
  }
}

function odczytaj({ x, y, szerokosc, wysokosc, temu, za }: WidokKarty): ZnanyWidok {
  return { obszar: { x0: x, y0: y, x1: x + szerokosc, y1: y + wysokosc }, dzialanie: Date.now() - temu, za };
}
