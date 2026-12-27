/**
 * Skróty klawiszowe na tablicy: cofanie, ponawianie, odznaczanie i działania na zaznaczeniu. W polu do pisania i w otwartym
 * oknie należą do przeglądarki.
 */
import type { DzialanieNaZaznaczeniu } from "./dzialaniaNaZaznaczeniu";
import { wPolu } from "./pole";

export interface Skroty extends Record<DzialanieNaZaznaczeniu, () => void> {
  cofnij(): void;
  ponow(): void;
  odznacz(): void;
}

/**
 * Te skróty nie odbierają przeglądarce jej działania, np. Escape ma nadal wychodzić z pełnego ekranu. Pozostałe ją
 * wyręczają, bo np. Ctrl+Y otwiera historię, Ctrl+D dodaje zakładkę, a Cmd+[ wychodzi z tablicy.
 */
const ZOSTAJE_PRZEGLADARCE = new Set<keyof Skroty>(["odznacz", "usunZaznaczone", "kopiuj", "wklej"]);
/** Przytrzymany klawisz mnożyłby kopie i działania do cofnięcia. */
const BEZ_POWTARZANIA = new Set<keyof Skroty>(["wklej", "powiel", "naWierzch", "podSpod"]);
/** Z Ctrl albo Cmd i bez Shift, bo np. Ctrl+Shift+C to narzędzia przeglądarki. */
const Z_CTRL = new Map<string, keyof Skroty>([
  ["c", "kopiuj"], ["v", "wklej"], ["d", "powiel"], ["]", "naWierzch"], ["[", "podSpod"], ["a", "zaznaczWidoczne"],
]);

/** Słucha do przerwania `signal`. */
export function sluchajSkrotow(skroty: Skroty, signal: AbortSignal) {
  window.addEventListener(
    "keydown",
    (zdarzenie) => {
      const nazwa = nazwaSkrotu(zdarzenie);
      if (!nazwa || wPolu(zdarzenie.target) || document.querySelector("dialog[open]")) return;
      if (!ZOSTAJE_PRZEGLADARCE.has(nazwa)) zdarzenie.preventDefault();
      if (!(zdarzenie.repeat && BEZ_POWTARZANIA.has(nazwa))) skroty[nazwa]();
    },
    { signal },
  );
}

function nazwaSkrotu({ key, ctrlKey, metaKey, shiftKey, altKey }: KeyboardEvent): keyof Skroty | null {
  if (key === "Escape") return "odznacz";
  if (key === "Delete" || key === "Backspace") return ctrlKey || metaKey || shiftKey || altKey ? null : "usunZaznaczone";
  if (altKey || !(ctrlKey || metaKey)) return null; // AltGr+Z to „ż”, a przeglądarka zgłasza AltGr jako Ctrl+Alt
  const klawisz = key.toLowerCase(); // z Shift albo Caps Lock przychodzi wielka litera
  if (klawisz === "z") return shiftKey ? "ponow" : "cofnij";
  if (shiftKey) return null;
  if (klawisz === "y") return ctrlKey ? "ponow" : null;
  return Z_CTRL.get(klawisz) ?? null;
}
