/** Rozpoznaje pole do pisania, w którym klawisze należą do tekstu, a nie do tablicy. Suwak i wybór koloru nim nie są. */

export function wPolu(cel: EventTarget | null): boolean {
  return cel instanceof Element && cel.closest('input:not([type="range"], [type="color"]), textarea, [contenteditable]') !== null;
}
