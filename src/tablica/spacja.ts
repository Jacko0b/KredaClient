/** Spacja trzymana poza polem do pisania: włącza przesuwanie tablicy myszą. */
import { wPolu } from "./pole";

/** Woła `poZmianie`, gdy spacja zostaje wciśnięta albo puszczona. Słucha do przerwania `signal`. */
export function pilnujSpacji(poZmianie: (wcisnieta: boolean) => void, signal: AbortSignal) {
  window.addEventListener(
    "keydown",
    ({ code, target }) => {
      if (code === "Space" && !wPolu(target)) poZmianie(true);
    },
    { signal },
  );
  window.addEventListener(
    "keyup",
    ({ code }) => {
      if (code === "Space") poZmianie(false);
    },
    { signal },
  );
  window.addEventListener("blur", () => poZmianie(false), { signal }); // puszczenie poza oknem nie dotrze
}
