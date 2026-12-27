/** Rozpoznaje, kiedy klawisze i pliki należą do pola lub okna nad tablicą, a nie do niej samej. */

/** Czy cel jest polem do pisania. Suwak i wybór koloru nim nie są. */
export function wPolu(cel: EventTarget | null): boolean {
  return cel instanceof Element && cel.closest('input:not([type="range"], [type="color"]), textarea, [contenteditable]') !== null;
}

export function otwarteOkno(): boolean {
  return document.querySelector("dialog[open]") !== null;
}

/** Czy skrót naciśnięty w tym miejscu należy do przeglądarki. */
export function klawiszeZajete(cel: EventTarget | null): boolean {
  return wPolu(cel) || otwarteOkno();
}
