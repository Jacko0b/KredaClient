/** Spacja trzymana poza polem do pisania: włącza przesuwanie tablicy myszą. */

/** Woła `poZmianie`, gdy spacja zostaje wciśnięta albo puszczona. Słucha do przerwania `signal`. */
export function pilnujSpacji(poZmianie: (wcisnieta: boolean) => void, signal: AbortSignal) {
  window.addEventListener(
    "keydown",
    ({ code, target }) => {
      const wPolu = target instanceof Element && target.closest("input, textarea, [contenteditable]");
      if (code === "Space" && !wPolu) poZmianie(true);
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
