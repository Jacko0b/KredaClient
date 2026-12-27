/**
 * Kopiowanie i wklejanie na tablicy. Elementy leżą w pamięci otwartej tablicy, a do schowka systemu trafia tylko
 * znacznik. Zastępuje on to, co tam było, więc obraz w schowku systemu zawsze jest skopiowany później niż elementy.
 */
import { klawiszeZajete } from "./pole";

const ZNACZNIK = "application/x-kreda";

interface Schowek {
  /** Zwraca, czy było co skopiować. */
  kopiuj(): boolean;
  wklejElementy(): void;
  wklejObrazy(pliki: File[]): void;
}

/** Słucha do przerwania `signal`. */
export function sluchajSchowka({ kopiuj, wklejElementy, wklejObrazy }: Schowek, signal: AbortSignal) {
  window.addEventListener("copy", (zdarzenie) => {
    if (klawiszeZajete(zdarzenie.target) || !kopiuj()) return;
    zdarzenie.clipboardData!.setData(ZNACZNIK, "1");
    zdarzenie.preventDefault(); // bez tego przeglądarka nie zapisze znacznika
  }, { signal });

  window.addEventListener("paste", (zdarzenie) => {
    if (klawiszeZajete(zdarzenie.target)) return;
    zdarzenie.preventDefault();
    const obrazy = [...zdarzenie.clipboardData!.files].filter(({ type }) => type.startsWith("image/"));
    if (obrazy.length > 0) wklejObrazy(obrazy);
    else wklejElementy();
  }, { signal });

  // Przytrzymane Ctrl+V zgłaszałoby wklejenie raz za razem.
  window.addEventListener("keydown", (zdarzenie) => {
    const { key, ctrlKey, metaKey, repeat, target } = zdarzenie;
    if (repeat && (ctrlKey || metaKey) && key.toLowerCase() === "v" && !klawiszeZajete(target)) zdarzenie.preventDefault();
  }, { signal });
}
