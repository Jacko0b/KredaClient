/** Rozpoznaje pole do pisania, w którym klawisze należą do tekstu, a nie do tablicy. */

export function wPolu(cel: EventTarget | null): boolean {
  return cel instanceof Element && cel.closest("input, textarea, [contenteditable]") !== null;
}
