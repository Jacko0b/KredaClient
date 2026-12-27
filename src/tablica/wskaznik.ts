/**
 * Mysz, palec, pen i kółko: decyduje, czy ruch należy do wybranego narzędzia, czy przesuwa lub przybliża tablicę,
 * i podaje narzędziu punkty tablicy. Kliknięcie, które coś zamknęło, do narzędzia nie dociera. Oznacza też na kontenerze,
 * co ma mówić kursor.
 */
import { odleglosc, type Punkt } from "./geometria";
import type { Narzedzie, PunktWskaznika, Zlapane } from "./narzedzia/narzedzie";
import { dopieroPoPrzeciagnieciu } from "./narzedzia/przeciaganie";
import { wPolu } from "./pole";
import { pilnujSpacji } from "./spacja";
import { dlugoscNaTablicy, miejsceNaTablicy, punktNaTablicy, type Widok } from "./widok";

const SRODKOWY = 1; // `button` środkowego przycisku myszy
// Ząbek kółka podaje dużo większe `deltaY` niż gładzik. Bez ograniczenia jeden przeskakiwałby cały zakres.
const NAJWIEKSZY_SKOK_KOLKA = 20;
/** Tyle według Pointer Events podaje przeglądarka, gdy pen nie mierzy nacisku. */
const NACISK_NIEZNANY = 0.5;

/** Zastępuje narzędzie przerwane w połowie ruchu. */
const BEZCZYNNE: Narzedzie = { nacisnieto() {}, przesunieto() {}, puszczono() {} };

export interface Sterowanie {
  wybraneNarzedzie(): Narzedzie | null;
  /** Płótno naciśnięto: zamyka to, co ekran ma nad nim otwarte, i mówi, czy coś zamknął. */
  zamknijOtwarte(): boolean;
  /** Narzędzie do przesuwania środkowym przyciskiem, ze spacją i dwoma palcami. */
  reka: Narzedzie;
  /** Usuwa to, co przerwane narzędzie zdążyło pokazać na żywo. */
  przerwij(): void;
  /** Osoba zaczyna ruch wskaźnikiem albo kółkiem, więc widok nie może się już zmieniać sam. */
  zatrzymajPrzejscie(): void;
  /** Ruch wskaźnikiem albo kółkiem się skończył, więc widok znów może się zmieniać sam. */
  poGescie(): void;
  przesunWidok(dx: number, dy: number): void;
  /** Zmienia przybliżenie (w granicach zakresu) tak, że miejsce pod punktem płótna zostaje pod nim. */
  przyblizDo(przyblizenie: number, naPlotnie: Punkt): void;
  /** Mysz, pen albo pierwszy z palców wskazują teraz to miejsce tablicy. */
  wskazano(miejsce: Punkt): void;
}

interface Ruch {
  narzedzie: Narzedzie;
  /** Bit w `buttons` przycisku, który zaczął ruch. */
  przycisk: number;
  palce: boolean;
  /** Tylko pen, który mierzy nacisk. Rozstrzyga się raz, żeby jedna kreska nie mieszała punktów z naciskiem i bez niego. */
  mierzyNacisk: boolean;
  /** Wskaźniki biorące udział w ruchu i ich miejsca w oknie. Więcej niż jeden mogą mieć tylko palce. */
  wskazniki: Map<number, Punkt>;
  /** Jak daleko od siebie były wskaźniki, gdy ręka ostatnio łapała lub przesuwała tablicę. */
  rozstaw: number;
}

/** Przy przesuwaniu dwoma palcami tablica idzie za punktem między nimi. */
function srodek(wskazniki: Map<number, Punkt>): Punkt {
  const punkty = [...wskazniki.values()];
  return {
    x: punkty.reduce((suma, { x }) => suma + x, 0) / punkty.length,
    y: punkty.reduce((suma, { y }) => suma + y, 0) / punkty.length,
  };
}

/** Średnia odległość wskaźników od ich środka. Jeden wskaźnik daje zero. */
function rozstaw(wskazniki: Map<number, Punkt>): number {
  const srodkowy = srodek(wskazniki);
  return [...wskazniki.values()].reduce((suma, punkt) => suma + odleglosc(punkt, srodkowy), 0) / wskazniki.size;
}

export function sluchajWskaznika(kontener: HTMLElement, widok: Widok, sterowanie: Sterowanie) {
  const { wybraneNarzedzie, zamknijOtwarte, reka, przerwij } = sterowanie;
  const { zatrzymajPrzejscie, poGescie, przesunWidok, przyblizDo, wskazano } = sterowanie;
  // Trwający ruch: zmiana narzędzia i spacja działają dopiero od następnego.
  let ruch: Ruch | null = null;
  let spacja = false;
  /** Ostatnie zdarzenie myszy lub pena. Null po dotknięciu, bo palec nie ma kursora. */
  let mysz: PointerEvent | null = null;
  /** Co złapie naciśnięcie pod myszą, a w trakcie ruchu: co złapało. */
  let moznaZlapac: Zlapane | null = null;
  let klatka: number | null = null;

  function naPlotnie({ x, y }: Punkt): Punkt {
    const { left, top } = kontener.getBoundingClientRect();
    return { x: x - left, y: y - top };
  }

  /** Do wywołania dopiero po zmianie widoku, bo od niego zależy miejsce na tablicy. */
  function zglosMiejsce(wOknie: Punkt) {
    wskazano(punktNaTablicy(widok, naPlotnie(wOknie)));
  }

  function zglosMiejsceWskaznika({ isPrimary, clientX, clientY }: PointerEvent) {
    if (isPrimary) zglosMiejsce({ x: clientX, y: clientY });
  }

  /** Palce przesuwają widok dopiero w `touchmove`, więc ich miejsce zgłasza wtedy `przesunietoPalce`. */
  function zglosMiejscePoRuchu(zdarzenie: PointerEvent) {
    if (!ruch?.palce || !ruch.narzedzie.przesuwaWidok) zglosMiejsceWskaznika(zdarzenie);
  }

  /** Punkt dla narzędzia, które zmienia tablicę. */
  function punkt(zdarzenie: PointerEvent, mierzyNacisk: boolean): PunktWskaznika {
    const wynik: PunktWskaznika = punktNaTablicy(widok, naPlotnie({ x: zdarzenie.clientX, y: zdarzenie.clientY }));
    if (zdarzenie.shiftKey) wynik.shift = true;
    if (zdarzenie.pointerType === "touch") wynik.palec = true;
    else if (mierzyNacisk) wynik.nacisk = Math.round(zdarzenie.pressure * 1000);
    return wynik;
  }

  function zapamietaj({ wskazniki }: Ruch, { pointerId, clientX, clientY }: PointerEvent) {
    wskazniki.set(pointerId, { x: clientX, y: clientY });
  }

  /** Dopisuje wskaźnik do ruchu. Ruch trwa potem także nad panelami i poza oknem. */
  function dolacz(trwajacy: Ruch, zdarzenie: PointerEvent) {
    zapamietaj(trwajacy, zdarzenie);
    kontener.setPointerCapture(zdarzenie.pointerId);
  }

  /** Miejsce tablicy między wskaźnikami, bez zaokrąglania: dla ręki, która przesuwa widok. */
  function miejsceSrodka({ wskazniki }: Ruch): Punkt {
    return miejsceNaTablicy(widok, naPlotnie(srodek(wskazniki)));
  }

  /** Narzędzie, które przesuwa widok, łapie tablicę między wskaźnikami. */
  function zlap(trwajacy: Ruch) {
    trwajacy.rozstaw = rozstaw(trwajacy.wskazniki);
    trwajacy.narzedzie.nacisnieto(miejsceSrodka(trwajacy));
  }

  /** Rozsunięcie palców przybliża, a potem ręka przesuwa złapane miejsce z powrotem pod ich środek. */
  function ciagnij(trwajacy: Ruch) {
    const teraz = rozstaw(trwajacy.wskazniki);
    if (trwajacy.rozstaw > 0 && teraz > 0) {
      przyblizDo((widok.przyblizenie * teraz) / trwajacy.rozstaw, naPlotnie(srodek(trwajacy.wskazniki)));
    }
    trwajacy.rozstaw = teraz;
    trwajacy.narzedzie.przesunieto([miejsceSrodka(trwajacy)]);
  }

  /** O tym, co widać pod kursorem, decyduje style/_tablica.scss. */
  function pokazKursor() {
    if (ruch?.narzedzie.przesuwaWidok) kontener.dataset.przesuwanie = "trwa";
    else if (!ruch && (spacja || wybraneNarzedzie()?.przesuwaWidok)) kontener.dataset.przesuwanie = "mozna";
    else delete kontener.dataset.przesuwanie;
    if (moznaZlapac) kontener.dataset.moznaZlapac = moznaZlapac;
    else delete kontener.dataset.moznaZlapac;
  }

  function szukajPodMysza() {
    klatka = null;
    if (ruch || !mysz) return;
    moznaZlapac = wybraneNarzedzie()?.zlapie?.(punkt(mysz, false)) ?? null;
    pokazKursor();
  }

  /**
   * Pokazuje kursor od razu, a elementu pod myszą szuka w następnej klatce, więc najwyżej raz na klatkę. W trakcie ruchu nie
   * szuka wcale: obowiązuje wynik z naciśnięcia, także gdy mysz wyprzedzi element.
   */
  function odswiezKursor() {
    if (!ruch) {
      if (mysz && wybraneNarzedzie()?.zlapie) klatka ??= requestAnimationFrame(szukajPodMysza);
      else moznaZlapac = null;
    }
    pokazKursor();
  }

  function zapamietajMysz(zdarzenie: PointerEvent) {
    mysz = zdarzenie.pointerType === "touch" ? null : zdarzenie;
    odswiezKursor();
  }

  /** Pole do pisania traci fokus, a z nim się zapisuje, dopiero po tym zdarzeniu. */
  function nacisnieto(zdarzenie: PointerEvent) {
    const zamyka = zamknijOtwarte() || wPolu(document.activeElement);
    if (ruch) {
      if (ruch.palce && zdarzenie.pointerType === "touch") dolozPalec(ruch, zdarzenie);
      return;
    }
    const { button } = zdarzenie;
    const wybrane = wybraneNarzedzie();
    if (!wybrane || (button !== 0 && button !== SRODKOWY)) return;
    zatrzymajPrzejscie();
    const narzedzie = button === SRODKOWY || spacja ? reka : wybrane;
    const palce = zdarzenie.pointerType === "touch";
    // Od razu, bo element mógł się pojawić lub zniknąć pod nieruchomą myszą. Pyta narzędzie bez nakładki czekającej
    // na przeciągnięcie, bo ta o elementach nic nie wie.
    moznaZlapac = palce ? null : (narzedzie.zlapie?.(punkt(zdarzenie, false)) ?? null);
    ruch = {
      narzedzie: zamyka && !narzedzie.przesuwaWidok
        ? dopieroPoPrzeciagnieciu(narzedzie, (piksele) => dlugoscNaTablicy(widok, piksele))
        : narzedzie,
      przycisk: button === SRODKOWY ? 4 : 1,
      palce,
      // Mysz i palec też podają jakiś nacisk, ale nic on nie znaczy.
      mierzyNacisk: zdarzenie.pointerType === "pen" && zdarzenie.pressure !== NACISK_NIEZNANY,
      wskazniki: new Map(),
      rozstaw: 0,
    };
    dolacz(ruch, zdarzenie);
    if (ruch.narzedzie.przesuwaWidok) zlap(ruch);
    else ruch.narzedzie.nacisnieto(punkt(zdarzenie, ruch.mierzyNacisk));
    pokazKursor();
  }

  /** Drugi palec przerywa to, co robił pierwszy. Po każdej zmianie liczby palców ręka łapie na nowo, więc bez skoku. */
  function dolozPalec(trwajacy: Ruch, zdarzenie: PointerEvent) {
    dolacz(trwajacy, zdarzenie);
    if (trwajacy.narzedzie !== reka) {
      przerwij();
      trwajacy.narzedzie = reka;
    }
    zlap(trwajacy);
    pokazKursor();
  }

  function przesunieto(zdarzenie: PointerEvent) {
    if (!ruch?.wskazniki.has(zdarzenie.pointerId)) return;
    const { narzedzie, przycisk, palce, mierzyNacisk } = ruch;
    if (narzedzie.przesuwaWidok && !(zdarzenie.buttons & przycisk)) {
      zakoncz(); // puszczenie przycisku nie dotarło, np. wypadło poza oknem
      return;
    }
    zapamietaj(ruch, zdarzenie); // także przy rysowaniu: drugi palec liczy środek od miejsca, w którym jest pierwszy
    if (!narzedzie.przesuwaWidok) {
      narzedzie.przesunieto(zdarzenie.getCoalescedEvents().map((posrednie) => punkt(posrednie, mierzyNacisk)));
    } else if (!palce) ciagnij(ruch);
  }

  /**
   * Przeglądarka zgłasza każdy palec osobnym `pointermove`, a po nich wszystkie razem jednym `touchmove`. Dopiero wtedy
   * odległość między palcami jest prawdziwa: z połowy ruchu przybliżenie dochodziłoby do granicy i już nie wracało.
   */
  function przesunietoPalce() {
    if (!ruch?.palce || !ruch.narzedzie.przesuwaWidok) return;
    ciagnij(ruch);
    const [pierwszy] = ruch.wskazniki.values();
    zglosMiejsce(pierwszy);
  }

  /** Shift działa od razu, bez czekania na ruch: narzędzie dostaje jeszcze raz to samo miejsce. Palec go nie używa. */
  function zmienionoShift({ key, repeat, shiftKey }: KeyboardEvent) {
    if (key !== "Shift" || repeat || !mysz || !ruch || ruch.narzedzie.przesuwaWidok) return;
    ruch.narzedzie.przesunieto([{ ...punkt(mysz, ruch.mierzyNacisk), shift: shiftKey || undefined }]);
  }

  function puszczono(zdarzenie: PointerEvent) {
    if (!ruch?.wskazniki.delete(zdarzenie.pointerId)) return;
    // Po dwóch palcach narzędziem jest już ręka, więc ten, który został, przesuwa dalej i nie rysuje.
    if (ruch.wskazniki.size > 0) zlap(ruch);
    else zakoncz();
  }

  function zakoncz() {
    ruch?.narzedzie.puszczono();
    ruch = null;
    odswiezKursor();
    poGescie();
  }

  function trwaZmienianie(): boolean {
    if (!ruch || ruch.narzedzie === BEZCZYNNE) return false;
    return !ruch.narzedzie.przesuwaWidok && !ruch.narzedzie.tylkoPokazuje;
  }

  function przerwijZmienianie() {
    if (!ruch || !trwaZmienianie()) return;
    przerwij();
    ruch.narzedzie = BEZCZYNNE;
    moznaZlapac = null;
    pokazKursor();
  }

  function przewinieto(zdarzenie: WheelEvent) {
    zdarzenie.preventDefault(); // bez tego gest w bok cofa w historii przeglądarki, a z Ctrl powiększa się strona
    if (ruch) return;
    zatrzymajPrzejscie();
    const { ctrlKey, metaKey, clientX, clientY, deltaX, deltaY } = zdarzenie;
    // Rozsuwanie palców na gładziku przeglądarka zgłasza jako kółko z Ctrl.
    if (ctrlKey || metaKey) {
      const skok = Math.min(NAJWIEKSZY_SKOK_KOLKA, Math.max(-NAJWIEKSZY_SKOK_KOLKA, deltaY));
      przyblizDo(widok.przyblizenie * Math.exp(-skok / 100), naPlotnie({ x: clientX, y: clientY }));
    } else {
      przesunWidok(dlugoscNaTablicy(widok, deltaX), dlugoscNaTablicy(widok, deltaY));
    }
    zglosMiejsce({ x: clientX, y: clientY }); // tablica przesunęła się pod nieruchomą myszą
    odswiezKursor();
    poGescie();
  }

  const sluchanie = new AbortController();
  const { signal } = sluchanie;
  kontener.addEventListener("pointerdown", nacisnieto, { signal });
  kontener.addEventListener("pointermove", przesunieto, { signal });
  // Po narzędziach, bo mysz i pen przesuwają widok w tym samym zdarzeniu.
  kontener.addEventListener("pointerdown", zglosMiejsceWskaznika, { signal });
  kontener.addEventListener("pointermove", zglosMiejscePoRuchu, { signal });
  // Po `nacisnieto`, żeby zaczęty ruch nie zaplanował już szukania.
  kontener.addEventListener("pointerdown", zapamietajMysz, { signal });
  kontener.addEventListener("pointermove", zapamietajMysz, { signal });
  kontener.addEventListener("touchmove", przesunietoPalce, { signal, passive: true });
  // Po dotyku przeglądarka tworzy `click`, który trafiłby w przycisk pojawiający się właśnie pod palcem, np. „Usuń”.
  // Pole do pisania traci fokus dopiero razem z tym kliknięciem, więc wtedy go nie zatrzymujemy.
  kontener.addEventListener(
    "touchstart",
    (zdarzenie) => !wPolu(document.activeElement) && zdarzenie.preventDefault(),
    { signal, passive: false },
  );
  kontener.addEventListener("pointerup", puszczono, { signal });
  kontener.addEventListener("pointercancel", puszczono, { signal }); // system przerwał ruch: to, co narysowane, zostaje
  kontener.addEventListener("lostpointercapture", puszczono, { signal });
  kontener.addEventListener("wheel", przewinieto, { signal, passive: false });
  // Środkowy przycisk włączałby w Windows autoprzewijanie.
  kontener.addEventListener("mousedown", (e) => e.button === SRODKOWY && e.preventDefault(), { signal });
  window.addEventListener("keydown", zmienionoShift, { signal });
  window.addEventListener("keyup", zmienionoShift, { signal });
  window.addEventListener("blur", () => ruch?.narzedzie.przesuwaWidok && zakoncz(), { signal });
  pilnujSpacji((wcisnieta) => {
    spacja = wcisnieta;
    pokazKursor();
  }, signal);

  return {
    /** Do wywołania po zmianie wybranego narzędzia. */
    pokazKursor: odswiezKursor,
    trwaRuch: () => ruch !== null,
    trwaZmienianie,
    przerwijZmienianie,
    usun() {
      sluchanie.abort();
      if (klatka !== null) cancelAnimationFrame(klatka);
    },
  };
}
