/**
 * Mysz, palec, pen i kółko: decyduje, czy ruch należy do wybranego narzędzia, czy przesuwa tablicę, i podaje
 * narzędziu punkty tablicy.
 */
import type { Punkt } from "./geometria";
import type { Narzedzie, PunktWskaznika } from "./narzedzia/narzedzie";
import { pilnujSpacji } from "./spacja";
import { dlugoscNaTablicy, punktNaTablicy, type Widok } from "./widok";

const SRODKOWY = 1; // `button` środkowego przycisku myszy

export interface Sterowanie {
  wybraneNarzedzie(): Narzedzie | null;
  /** Narzędzie do przesuwania środkowym przyciskiem, ze spacją i dwoma palcami. */
  reka: Narzedzie;
  /** Usuwa to, co przerwane narzędzie zdążyło pokazać na żywo. */
  przerwij(): void;
  przesunWidok(dx: number, dy: number): void;
}

interface Ruch {
  narzedzie: Narzedzie;
  /** Bit w `buttons` przycisku, który zaczął ruch. */
  przycisk: number;
  palce: boolean;
  /** Wskaźniki biorące udział w ruchu i ich miejsca w oknie. Więcej niż jeden mogą mieć tylko palce. */
  wskazniki: Map<number, Punkt>;
}

export function sluchajWskaznika(kontener: HTMLElement, widok: Widok, sterowanie: Sterowanie) {
  const { wybraneNarzedzie, reka, przerwij, przesunWidok } = sterowanie;
  // Trwający ruch: zmiana narzędzia i spacja działają dopiero od następnego.
  let ruch: Ruch | null = null;
  let spacja = false;

  function miejsce({ x, y }: Punkt): Punkt {
    const { left, top } = kontener.getBoundingClientRect();
    return punktNaTablicy(widok, { x: x - left, y: y - top });
  }

  function punkt(zdarzenie: PointerEvent): PunktWskaznika {
    const naTablicy = miejsce({ x: zdarzenie.clientX, y: zdarzenie.clientY });
    // Mysz i palec też podają jakiś nacisk, ale nic on nie znaczy.
    return zdarzenie.pointerType === "pen" ? { ...naTablicy, nacisk: Math.round(zdarzenie.pressure * 1000) } : naTablicy;
  }

  /** Przy przesuwaniu dwoma palcami tablica idzie za punktem między nimi. */
  function srodek(wskazniki: Map<number, Punkt>): Punkt {
    const punkty = [...wskazniki.values()];
    return {
      x: punkty.reduce((suma, { x }) => suma + x, 0) / punkty.length,
      y: punkty.reduce((suma, { y }) => suma + y, 0) / punkty.length,
    };
  }

  function zapamietaj({ wskazniki }: Ruch, { pointerId, clientX, clientY }: PointerEvent) {
    wskazniki.set(pointerId, { x: clientX, y: clientY });
  }

  /** Dopisuje wskaźnik do ruchu. Ruch trwa potem także nad panelami i poza oknem. */
  function dolacz(trwajacy: Ruch, zdarzenie: PointerEvent) {
    zapamietaj(trwajacy, zdarzenie);
    kontener.setPointerCapture(zdarzenie.pointerId);
  }

  /** O tym, co widać pod kursorem, decyduje App.scss. */
  function pokazKursor() {
    if (ruch?.narzedzie.przesuwaWidok) kontener.dataset.przesuwanie = "trwa";
    else if (!ruch && (spacja || wybraneNarzedzie()?.przesuwaWidok)) kontener.dataset.przesuwanie = "mozna";
    else delete kontener.dataset.przesuwanie;
  }

  function nacisnieto(zdarzenie: PointerEvent) {
    if (ruch) {
      if (ruch.palce && zdarzenie.pointerType === "touch") dolozPalec(ruch, zdarzenie);
      return;
    }
    const { button } = zdarzenie;
    const wybrane = wybraneNarzedzie();
    if (!wybrane || (button !== 0 && button !== SRODKOWY)) return;
    ruch = {
      narzedzie: button === SRODKOWY || spacja ? reka : wybrane,
      przycisk: button === SRODKOWY ? 4 : 1,
      palce: zdarzenie.pointerType === "touch",
      wskazniki: new Map(),
    };
    dolacz(ruch, zdarzenie);
    ruch.narzedzie.nacisnieto(punkt(zdarzenie));
    pokazKursor();
  }

  /** Drugi palec przerywa to, co robił pierwszy. Po każdej zmianie liczby palców ręka łapie na nowo, więc bez skoku. */
  function dolozPalec(trwajacy: Ruch, zdarzenie: PointerEvent) {
    dolacz(trwajacy, zdarzenie);
    if (trwajacy.narzedzie !== reka) {
      przerwij();
      trwajacy.narzedzie = reka;
    }
    reka.nacisnieto(miejsce(srodek(trwajacy.wskazniki)));
    pokazKursor();
  }

  function przesunieto(zdarzenie: PointerEvent) {
    if (!ruch?.wskazniki.has(zdarzenie.pointerId)) return;
    const { narzedzie, przycisk, wskazniki } = ruch;
    if (narzedzie.przesuwaWidok && !(zdarzenie.buttons & przycisk)) {
      zakoncz(); // puszczenie przycisku nie dotarło, np. wypadło poza oknem
      return;
    }
    zapamietaj(ruch, zdarzenie); // także przy rysowaniu: drugi palec liczy środek od miejsca, w którym jest pierwszy
    if (narzedzie.przesuwaWidok) narzedzie.przesunieto([miejsce(srodek(wskazniki))]);
    else narzedzie.przesunieto(zdarzenie.getCoalescedEvents().map(punkt));
  }

  function puszczono(zdarzenie: PointerEvent) {
    if (!ruch?.wskazniki.delete(zdarzenie.pointerId)) return;
    // Po dwóch palcach narzędziem jest już ręka, więc ten, który został, przesuwa dalej i nie rysuje.
    if (ruch.wskazniki.size > 0) ruch.narzedzie.nacisnieto(miejsce(srodek(ruch.wskazniki)));
    else zakoncz();
  }

  function zakoncz() {
    ruch?.narzedzie.puszczono();
    ruch = null;
    pokazKursor();
  }

  function przewinieto(zdarzenie: WheelEvent) {
    if (zdarzenie.ctrlKey) return; // przybliżanie
    zdarzenie.preventDefault(); // bez tego gest w bok cofa w historii przeglądarki
    if (ruch) return;
    przesunWidok(dlugoscNaTablicy(widok, zdarzenie.deltaX), dlugoscNaTablicy(widok, zdarzenie.deltaY));
  }

  const sluchanie = new AbortController();
  const { signal } = sluchanie;
  kontener.addEventListener("pointerdown", nacisnieto, { signal });
  kontener.addEventListener("pointermove", przesunieto, { signal });
  kontener.addEventListener("pointerup", puszczono, { signal });
  kontener.addEventListener("pointercancel", puszczono, { signal }); // system przerwał ruch: to, co narysowane, zostaje
  kontener.addEventListener("lostpointercapture", puszczono, { signal });
  kontener.addEventListener("wheel", przewinieto, { signal, passive: false });
  // Środkowy przycisk włączałby w Windows autoprzewijanie.
  kontener.addEventListener("mousedown", (e) => e.button === SRODKOWY && e.preventDefault(), { signal });
  window.addEventListener("blur", () => ruch?.narzedzie.przesuwaWidok && zakoncz(), { signal });
  pilnujSpacji((wcisnieta) => {
    spacja = wcisnieta;
    pokazKursor();
  }, signal);

  return {
    /** Do wywołania po zmianie wybranego narzędzia. */
    pokazKursor,
    usun: () => sluchanie.abort(),
  };
}
