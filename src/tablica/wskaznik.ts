/** Mysz, palec i pen: zamienia zdarzenia przeglądarki na punkty tablicy i przekazuje je narzędziu. */
import type { Narzedzie, PunktWskaznika } from "./narzedzia/narzedzie";
import { punktNaTablicy, type Widok } from "./widok";

/** Zwraca funkcję, która kończy słuchanie. */
export function sluchajWskaznika(
  kontener: HTMLElement,
  widok: Widok,
  wybraneNarzedzie: () => Narzedzie | null,
): () => void {
  // Trwający ruch: drugi palec go nie zakłóca, a zmiana narzędzia działa dopiero od następnego.
  let ruch: { wskaznik: number; narzedzie: Narzedzie } | null = null;

  function punkt(zdarzenie: PointerEvent): PunktWskaznika {
    const { left, top } = kontener.getBoundingClientRect();
    const miejsce = punktNaTablicy(widok, { x: zdarzenie.clientX - left, y: zdarzenie.clientY - top });
    // Mysz i palec też podają jakiś nacisk, ale nic on nie znaczy.
    return zdarzenie.pointerType === "pen" ? { ...miejsce, nacisk: Math.round(zdarzenie.pressure * 1000) } : miejsce;
  }

  function nacisnieto(zdarzenie: PointerEvent) {
    const narzedzie = wybraneNarzedzie();
    if (ruch || !narzedzie || zdarzenie.button !== 0) return;
    ruch = { wskaznik: zdarzenie.pointerId, narzedzie };
    kontener.setPointerCapture(zdarzenie.pointerId); // ruch trwa także nad panelami i poza oknem
    narzedzie.nacisnieto(punkt(zdarzenie));
  }

  function przesunieto(zdarzenie: PointerEvent) {
    if (ruch?.wskaznik !== zdarzenie.pointerId) return;
    ruch.narzedzie.przesunieto(zdarzenie.getCoalescedEvents().map(punkt));
  }

  function puszczono(zdarzenie: PointerEvent) {
    if (ruch?.wskaznik !== zdarzenie.pointerId) return;
    ruch.narzedzie.puszczono();
    ruch = null;
  }

  const sluchanie = new AbortController();
  const { signal } = sluchanie;
  kontener.addEventListener("pointerdown", nacisnieto, { signal });
  kontener.addEventListener("pointermove", przesunieto, { signal });
  kontener.addEventListener("pointerup", puszczono, { signal });
  kontener.addEventListener("pointercancel", puszczono, { signal }); // system przerwał ruch: to, co narysowane, zostaje
  return () => sluchanie.abort();
}
