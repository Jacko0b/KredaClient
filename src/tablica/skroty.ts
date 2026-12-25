/** Skróty klawiszowe cofania i ponawiania na tablicy. W polu do pisania i w otwartym oknie należą do przeglądarki. */
import { wPolu } from "./pole";

export interface Skroty {
  cofnij(): void;
  ponow(): void;
}

/** Słucha do przerwania `signal`. */
export function sluchajSkrotow(skroty: Skroty, signal: AbortSignal) {
  window.addEventListener(
    "keydown",
    (zdarzenie) => {
      const nazwa = nazwaSkrotu(zdarzenie);
      if (!nazwa || wPolu(zdarzenie.target) || document.querySelector("dialog[open]")) return;
      zdarzenie.preventDefault(); // Ctrl+Y otwiera w Chrome historię przeglądarki
      skroty[nazwa]();
    },
    { signal },
  );
}

function nazwaSkrotu({ key, ctrlKey, metaKey, shiftKey, altKey }: KeyboardEvent): keyof Skroty | null {
  if (altKey || !(ctrlKey || metaKey)) return null; // AltGr+Z to „ż”, a przeglądarka zgłasza AltGr jako Ctrl+Alt
  const klawisz = key.toLowerCase(); // z Shift albo Caps Lock przychodzi wielka litera
  if (klawisz === "z") return shiftKey ? "ponow" : "cofnij";
  return klawisz === "y" && ctrlKey && !shiftKey ? "ponow" : null;
}
