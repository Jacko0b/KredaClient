/**
 * Wielkość bitmap trzymanych w pamięci: ile razy zmniejszyć każdą o połowę, żeby razem zmieściły się we wspólnym limicie,
 * niezależnie od liczby obrazów oraz rozmiaru plików i elementów.
 */

/** Wszystkie bitmapy razem. Piksel zajmuje 4 bajty, więc to 256 MB. */
export const LIMIT_PIKSELI = 4 ** 13;

export interface Wymiary {
  width: number;
  height: number;
}

export interface Zapotrzebowanie {
  /** Wymiary samego pliku. */
  wymiary: Wymiary;
  /** Ile połowień wystarcza, żeby bitmapa była na ekranie ostra. */
  polowienia: number;
}

export function poPolowieniach({ width, height }: Wymiary, polowienia: number): Wymiary {
  const bok = (caly: number) => Math.max(1, Math.round(caly / 2 ** polowienia));
  return { width: bok(width), height: bok(height) };
}

/**
 * Podaje, ile razy zmniejszyć każdą bitmapę. Gdy razem się nie mieszczą, obniża największą dozwoloną wielkość jednej, więc
 * tracą najpierw te, które zajmują najwięcej, a zwykłe zdjęcie obok nich zostaje ostre.
 */
export function podzielLimit<Klucz>(potrzebne: Map<Klucz, Zapotrzebowanie>): Map<Klucz, number> {
  // Kończy się najpóźniej przy jednym pikselu na bitmapę: tylu plików, ile wynosi limit, serwer nie pomieści.
  for (let najwieksza = LIMIT_PIKSELI; ; najwieksza /= 4) {
    const podzial = new Map<Klucz, number>();
    let suma = 0;
    for (const [klucz, { wymiary, polowienia }] of potrzebne) {
      let ile = polowienia;
      while (piksele(poPolowieniach(wymiary, ile)) > najwieksza) ile++;
      podzial.set(klucz, ile);
      suma += piksele(poPolowieniach(wymiary, ile));
    }
    if (suma <= LIMIT_PIKSELI) return podzial;
  }
}

function piksele({ width, height }: Wymiary): number {
  return width * height;
}
