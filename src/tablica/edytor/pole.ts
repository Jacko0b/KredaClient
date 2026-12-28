/**
 * Pole do pisania nad płótnem: daje karetkę, zaznaczanie i klawiaturę. Jego litery są przezroczyste, a widoczne rysuje płótno
 * tą samą funkcją co gotowy tekst, więc po zakończeniu nic nie skacze. Ten folder wczytuje się dopiero przy pierwszym użyciu.
 */
import type { Obrys, Punkt } from "../geometria";
import { RODZINA, WYSOKOSC_WIERSZA } from "../pismo";
import { trescTekstu, type Tekst } from "../rodzaje/tekst";
import { dlugoscNaTablicy, ukladOdMiejsca, type Widok } from "../widok";
import { NAJWIECEJ_ZNAKOW, oczyszczony, uciety, wolneZnaki } from "./oczyszczanie";
import { miejsceKaretki, pozycjaKaretki, zmierz } from "./pomiar";
import { drogaDoWolnego, type Panele } from "./wolneMiejsce";

const PODPOWIEDZ = "Wpisz tekst";
/** W polu z mniejszymi literami iOS przybliża stronę. */
const NAJMNIEJSZE_LITERY = 16;
/** Zapas na karetkę za ostatnią literą i na zaokrąglenia. Bez niego przeglądarka przewijałaby treść pola. */
const ZAPAS = 2;

interface OtoczeniePola {
  kontener: HTMLElement;
  widok: Readonly<Widok>;
  poczatkowy: Tekst;
  /** Miejsce na tablicy, przy którym ma stanąć karetka. */
  karetka: Punkt;
  przesunWidok(dx: number, dy: number): void;
  panele?(): Panele;
  /** Tekst ma inną treść, miejsce albo rozmiar. */
  poZmianie(tekst: Tekst): void;
  /** Czy ostatnio wpisany tekst został ucięty. */
  poLimicie(przekroczony: boolean): void;
  zakoncz(escape: boolean): void;
}

/** Otwarte pole nie ma jeszcze fokusu: daje mu go `wejdz`. */
export function otworzPole(otoczenie: OtoczeniePola) {
  const { kontener, widok, przesunWidok, panele, poZmianie, poLimicie, zakoncz } = otoczenie;
  let element = otoczenie.poczatkowy;
  const sluchanie = new AbortController();
  const { signal } = sluchanie;

  const warstwa = document.createElement("div");
  warstwa.className = "pisanie";
  const pole = document.createElement("textarea");
  pole.ariaLabel = "Tekst na tablicy";
  pole.placeholder = PODPOWIEDZ;
  pole.wrap = "off";
  pole.spellcheck = false;
  pole.style.fontFamily = RODZINA;
  pole.style.lineHeight = String(WYSOKOSC_WIERSZA);
  pole.value = trescTekstu(element);
  warstwa.append(pole);
  kontener.append(warstwa);

  function rozmiarLiter(): number {
    return element.fragmenty[0].rozmiar;
  }

  /** Ustawia pole na ekranie dokładnie tam, gdzie płótno rysuje tekst. */
  function nadaz() {
    const { a, e, f } = ukladOdMiejsca(widok, 1, element); // w pikselach CSS, więc bez gęstości ekranu
    const litery = Math.max(NAJMNIEJSZE_LITERY, rozmiarLiter() * a);
    const skala = (rozmiarLiter() * a) / litery;
    const { szerokosc, wysokosc } = pole.value ? element : zmierz([{ ...element.fragmenty[0], tekst: PODPOWIEDZ }]);
    pole.style.fontSize = `${litery}px`;
    pole.style.width = `${(szerokosc * a) / skala + ZAPAS}px`;
    pole.style.height = `${(wysokosc * a) / skala + ZAPAS}px`;
    pole.style.transform = `translate(${e}px, ${f}px) scale(${skala})`;
    pole.style.setProperty("--skala", String(skala));
  }

  function zmien(nowy: Tekst) {
    element = { ...nowy, ...zmierz(nowy.fragmenty) };
    nadaz();
    poZmianie(element);
  }

  /** Cała treść jednym fragmentem o wyglądzie pierwszego. Czyści ją jeszcze raz, bo klawiatury ekranowej nie da się zatrzymać. */
  function zTresciaPola(wzor: Tekst): Tekst {
    const tekst = uciety(oczyszczony(pole.value), NAJWIECEJ_ZNAKOW);
    return { ...wzor, fragmenty: [{ ...wzor.fragmenty[0], tekst }] };
  }

  function karetkaWOknie(): Obrys {
    const pozycja = pole.selectionDirection === "backward" ? pole.selectionStart : pole.selectionEnd;
    const { x, y } = miejsceKaretki(pole.value, pozycja, rozmiarLiter());
    const { a, e, f } = ukladOdMiejsca(widok, 1, element);
    const { left, top } = kontener.getBoundingClientRect();
    const [x0, y0] = [left + e + x * a, top + f + y * a];
    return { x0, y0, x1: x0, y1: y0 + rozmiarLiter() * WYSOKOSC_WIERSZA * a };
  }

  function odslonKaretke() {
    if (!panele) return;
    const { offsetLeft: x0, offsetTop: y0, width, height } = visualViewport!;
    const { dx, dy } = drogaDoWolnego(karetkaWOknie(), { x0, y0, x1: x0 + width, y1: y0 + height }, panele());
    przesunWidok(dlugoscNaTablicy(widok, dx), dlugoscNaTablicy(widok, dy));
  }

  /** Zatrzymuje tylko to, co trzeba poprawić, i wstawia poprawione tak, żeby Ctrl+Z nadal to cofało. */
  function przedWpisaniem(zdarzenie: InputEvent) {
    const wpisywany = zdarzenie.inputType === "insertLineBreak" ? "\n" : zdarzenie.data;
    if (!wpisywany || !zdarzenie.cancelable) return;
    const reszta = pole.value.slice(0, pole.selectionStart) + pole.value.slice(pole.selectionEnd);
    const czysty = oczyszczony(wpisywany);
    const wstawiany = uciety(czysty, wolneZnaki(reszta));
    if (wstawiany !== wpisywany) {
      zdarzenie.preventDefault();
      if (wstawiany) document.execCommand("insertText", false, wstawiany);
    }
    if (wstawiany !== czysty) poLimicie(true); // po wstawieniu, bo ono samo zgłasza, że tekst się mieści
  }

  pole.addEventListener("beforeinput", przedWpisaniem, { signal });
  pole.addEventListener("input", () => {
    zmien(zTresciaPola(element));
    poLimicie(trescTekstu(element) !== oczyszczony(pole.value));
    odslonKaretke();
  }, { signal });
  pole.addEventListener("keydown", ({ key, isComposing }) => {
    if (key === "Escape" && !isComposing) zakoncz(true);
  }, { signal });
  pole.addEventListener("blur", () => {
    // Po przełączeniu okna pole nadal ma fokus w dokumencie.
    if (document.activeElement !== pole) zakoncz(false);
  }, { signal });
  // Naciśnięcie w polu ustawia karetkę i nie należy do narzędzia. Kółko przechodzi dalej i rusza tablicę.
  pole.addEventListener("pointerdown", (zdarzenie) => zdarzenie.stopPropagation(), { signal });
  document.addEventListener("selectionchange", () => {
    if (document.activeElement === pole) odslonKaretke();
  }, { signal });
  for (const typ of ["resize", "scroll"]) visualViewport!.addEventListener(typ, odslonKaretke, { signal });

  return {
    /** Do wywołania po każdej zmianie widoku. */
    nadaz,
    wejdz() {
      nadaz();
      const { x, y } = otoczenie.karetka;
      const pozycja = pozycjaKaretki(pole.value, { x: x - element.x, y: y - element.y }, rozmiarLiter());
      pole.setSelectionRange(pozycja, pozycja);
      pole.focus({ preventScroll: true });
      odslonKaretke();
    },
    /** Ktoś zmienił poprawiany tekst: pole bierze od niego miejsce i wygląd, a treść zostaje moja. */
    przenies(zmieniony: Tekst) {
      zmien(zTresciaPola(zmieniony));
    },
    usun() {
      sluchanie.abort();
      warstwa.remove();
    },
  };
}
