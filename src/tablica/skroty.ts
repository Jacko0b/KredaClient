/**
 * Skróty klawiszowe na tablicy: cofanie, ponawianie i odznaczanie. W polu do pisania i w otwartym oknie należą do
 * przeglądarki.
 */
import { wPolu } from "./pole";

export interface Skroty {
  cofnij(): void;
  ponow(): void;
  odznacz(): void;
}

/** Słucha do przerwania `signal`. */
export function sluchajSkrotow(skroty: Skroty, signal: AbortSignal) {
  window.addEventListener(
    "keydown",
    (zdarzenie) => {
      const nazwa = nazwaSkrotu(zdarzenie);
      if (!nazwa || wPolu(zdarzenie.target) || document.querySelector("dialog[open]")) return;
      // Ctrl+Y otwiera w Chrome historię przeglądarki. Escape ma nadal wychodzić z pełnego ekranu.
      if (nazwa !== "odznacz") zdarzenie.preventDefault();
      skroty[nazwa]();
    },
    { signal },
  );
}

function nazwaSkrotu({ key, ctrlKey, metaKey, shiftKey, altKey }: KeyboardEvent): keyof Skroty | null {
  if (key === "Escape") return "odznacz";
  if (altKey || !(ctrlKey || metaKey)) return null; // AltGr+Z to „ż”, a przeglądarka zgłasza AltGr jako Ctrl+Alt
  const klawisz = key.toLowerCase(); // z Shift albo Caps Lock przychodzi wielka litera
  if (klawisz === "z") return shiftKey ? "ponow" : "cofnij";
  return klawisz === "y" && ctrlKey && !shiftKey ? "ponow" : null;
}
