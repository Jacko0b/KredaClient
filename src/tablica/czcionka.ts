/** Wczytywanie czcionki tekstów z własnego adresu. Pobiera się dopiero, gdy jest co nią napisać. */
import plikRozszerzonej from "@fontsource-variable/open-sans/files/open-sans-latin-ext-wght-normal.woff2";
import plikLacinskiej from "@fontsource-variable/open-sans/files/open-sans-latin-wght-normal.woff2";
import { LACINSKA, ROZSZERZONA } from "./pismo";

/** Wspólne dla całej strony. Po niepowodzeniu znów null, więc następna próba zaczyna od nowa. */
let wczytana: Promise<void> | null = null;

async function pobierz() {
  const kroje = [new FontFace(LACINSKA, `url(${plikLacinskiej})`), new FontFace(ROZSZERZONA, `url(${plikRozszerzonej})`)];
  await Promise.all(kroje.map((kroj) => kroj.load()));
  kroje.forEach((kroj) => document.fonts.add(kroj));
}

function wczytajCzcionke(): Promise<void> {
  wczytana ??= pobierz().catch((blad) => {
    wczytana = null;
    throw blad;
  });
  return wczytana;
}

/** Czcionka jednego płótna. `odswiez` rysuje teksty od nowa, bo wyglądają teraz inaczej. */
export function utworzCzcionke(odswiez: () => void) {
  let zaczeta = false;
  let gotowa = false;
  let usunieta = false;

  /** Odrzucona obietnica znaczy, że litery mają zapasowy krój. */
  async function wczytaj() {
    zaczeta = true;
    try {
      await wczytajCzcionke();
    } finally {
      gotowa = true;
      if (!usunieta) odswiez();
    }
  }

  return {
    wczytaj,
    /** Czy można już rysować litery. Pierwsze pytanie zaczyna wczytywanie. Po nieudanym też można, krojem zapasowym. */
    gotowa(): boolean {
      if (!zaczeta) wczytaj().catch(() => {});
      return gotowa;
    },
    usun() {
      usunieta = true;
    },
  };
}

export type Czcionka = ReturnType<typeof utworzCzcionke>;
