/** Co z wpisywanego lub wklejanego tekstu trafia do pola: bez znaków sterujących i najwyżej tyle, ile przyjmie serwer. */

/** W znakach Unicode, tak jak liczy serwer. */
export const NAJWIECEJ_ZNAKOW = 10_000;

const TABULATOR = "    ";

export function oczyszczony(tekst: string): string {
  return tekst
    .replace(/\r\n?|[\u2028\u2029]/g, "\n")
    .replace(/\t/g, TABULATOR)
    .replace(/[^\P{Cc}\n]/gu, "");
}

/** Początek tekstu, najwyżej tylu znaków. Nie rozcina emoji, które w JavaScripcie zajmuje dwa miejsca. */
export function uciety(tekst: string, znaki: number): string {
  return tekst.length <= znaki ? tekst : [...tekst].slice(0, znaki).join("");
}

/** Ile znaków zmieści się jeszcze w polu obok `reszta`, czyli tekstu, który w nim zostaje. */
export function wolneZnaki(reszta: string): number {
  return Math.max(0, NAJWIECEJ_ZNAKOW - [...reszta].length);
}
