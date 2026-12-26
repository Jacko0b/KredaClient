/** Na co patrzą osoby na tablicy: wysyłanie mojego widoku i pamiętanie cudzych, żeby dało się do nich przejść. */
import type { Obrys } from "../tablica/geometria";
import { najwyzejCo } from "./odstep";
import type { Obecny, WidokKarty } from "./protokol";

const ODSTEP = 100;
const NAJDAWNIEJ = 30 * 24 * 60 * 60 * 1000; // dawniejszego działania serwer nie przyjmuje

export function wysylanieWidoku(wyslij: (widok: WidokKarty) => void) {
  let obszar: Obrys | undefined;
  // Zwykły zegar, bo `performance.now()` może stać, gdy komputer śpi, i dawne działanie wyglądałoby na świeże.
  let dzialanie = 0;

  const wyslijObecny = najwyzejCo(ODSTEP, () => {
    if (!obszar) return;
    const { x0, y0, x1, y1 } = obszar;
    wyslij({
      x: Math.round(x0),
      y: Math.round(y0),
      szerokosc: Math.max(1, Math.round(x1 - x0)),
      wysokosc: Math.max(1, Math.round(y1 - y0)),
      temu: Math.min(NAJDAWNIEJ, Math.max(0, Date.now() - dzialanie)),
    });
  });

  return {
    /** Osoba coś zrobiła w tej karcie, na przykład zmieniła widok na `nowy`. */
    poDzialaniu(nowy = obszar) {
      obszar = nowy;
      dzialanie = Date.now();
      wyslijObecny();
    },
    /** Wysyła ostatni widok, choć osoba nic nie zrobiła, na przykład po powrocie połączenia. */
    wyslijObecny,
  };
}

interface Karta {
  konto: number;
  /** Nie ma go, dopóki karta nie poda widoku. */
  widok?: { obszar: Obrys; dzialanie: number };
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

  /** Obszar z tej karty osoby, w której ostatnio coś zrobiła. Przy równym czasie wygrywa widok, który przyszedł później. */
  obszarOsoby(konto: number): Obrys | undefined {
    const widoki = [...this.karty.values()].flatMap((karta) => (karta.konto === konto && karta.widok ? [karta.widok] : []));
    return widoki.sort((a, b) => a.dzialanie - b.dzialanie).at(-1)?.obszar;
  }
}

function odczytaj({ x, y, szerokosc, wysokosc, temu }: WidokKarty) {
  return { obszar: { x0: x, y0: y, x1: x + szerokosc, y1: y + wysokosc }, dzialanie: Date.now() - temu };
}
