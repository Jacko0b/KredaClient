/**
 * Pisanie na tablicy: kiedy pole jest otwarte, co z niego widać i co trafia na tablicę po zakończeniu. Samo pole jest
 * w edytor/, który wczytuje się osobno, dopiero gdy będzie potrzebny.
 */
import type { Czcionka } from "./czcionka";
import type { Panele } from "./edytor/wolneMiejsce";
import type { Elementy } from "./elementy";
import { suma, type Obrys, type Punkt } from "./geometria";
import type { Dzialanie } from "./historia";
import { WYSOKOSC_WIERSZA } from "./pismo";
import { jestTekstem, tekst, trescTekstu, type Tekst } from "./rodzaje/tekst";
import type { Widok } from "./widok";

type Edytor = typeof import("./edytor/pole");

const ROZMIAR = 240;
const KOLOR = "#000000";

/** Po czym poznać, że osoba zajęła się czymś innym: naciśnięcie albo przejście fokusu gdziekolwiek na stronie. */
const INNE_ZAJECIA = ["pointerdown", "focusin"] as const;

export type BladPisania = "wczytywanie" | "zaDlugi";

export interface SluchaczePisania {
  /** Pole się otworzyło albo zamknęło. Na początku jest zamknięte. */
  poPisaniu?(trwa: boolean): void;
  /** Pisanie skończył Escape, więc fokus trzeba oddać narzędziu. */
  poEscape?(): void;
  /** Dlaczego nie da się pisać: tylko po zmianie. Na początku null. */
  poBledziePisania?(blad: BladPisania | null): void;
  /** Gdzie stoją panele, pod którymi nie widać pisanego tekstu. */
  panele?(): Panele;
}

interface OtoczeniePisania {
  kontener: HTMLElement;
  widok: Readonly<Widok>;
  elementy: Elementy;
  czcionka: Czcionka;
  przesunWidok(dx: number, dy: number): void;
  odswiezGotowe(obszar: Obrys): void;
  odswiezNaZywo(obszar: Obrys): void;
  wykonaj(dzialanie: Dzialanie, poOdrzuceniu?: () => void): void;
}

/** Pole do otwarcia: miejsce kliknięcia i to, w który tekst trafiło. */
interface Prosba {
  miejsce: Punkt;
  idTekstu?: string;
}

interface Pisane {
  pole: ReturnType<Edytor["otworzPole"]>;
  /** Tekst w obecnej postaci. Rysuje go warstwa ruchu na żywo. */
  teraz: Tekst;
  /** Poprawiany tekst z chwili otwarcia pola. Null, gdy powstaje nowy. */
  przedtem: Tekst | null;
  /** Poprawiany tekst w postaci, w której pole ostatnio widziało go na tablicy. */
  widziany: Tekst | null;
}

export function utworzPisanie(otoczenie: OtoczeniePisania, sluchacze: SluchaczePisania) {
  const { elementy, czcionka, odswiezGotowe, odswiezNaZywo, wykonaj } = otoczenie;
  let edytor: Edytor | null = null;
  let trwaWczytywanie = false;
  /** Kliknięcie, które czeka na wczytanie edytora. */
  let czekajaca: Prosba | null = null;
  let pisane: Pisane | null = null;
  let ogloszonyBlad: BladPisania | null = null;

  function oglosBlad(blad: BladPisania | null) {
    if (blad === ogloszonyBlad) return;
    ogloszonyBlad = blad;
    sluchacze.poBledziePisania?.(blad);
  }

  function zaczekaj(prosba: Prosba) {
    czekajaca = prosba;
    // Przechwytuje, bo panele i pola zatrzymują część zdarzeń u siebie.
    INNE_ZAJECIA.forEach((typ) => document.addEventListener(typ, zrezygnuj, { capture: true }));
  }

  /** Pole, które czeka na wczytanie edytora, już się nie otworzy. */
  function zrezygnuj() {
    czekajaca = null;
    INNE_ZAJECIA.forEach((typ) => document.removeEventListener(typ, zrezygnuj, { capture: true }));
  }

  /** Czeka też na czcionkę, bo rozmiar pola zmierzony inną byłby zły u wszystkich. */
  async function przygotuj() {
    if (edytor || trwaWczytywanie) return;
    trwaWczytywanie = true;
    try {
      [edytor] = await Promise.all([import("./edytor/pole"), czcionka.wczytaj()]);
    } catch {
      if (czekajaca) oglosBlad("wczytywanie");
    }
    trwaWczytywanie = false;
    const prosba = czekajaca;
    zrezygnuj();
    if (edytor && prosba) otworz(edytor, prosba);
  }

  /** Null także wtedy, gdy przeglądarka zapomniała tekst po odejściu daleko. Czy ktoś go usunął, mówi `moznaZmienic`. */
  function obecny(id: string): Tekst | null {
    const element = elementy.znajdz(id)?.element;
    return element && jestTekstem(element) ? element : null;
  }

  function otworz({ otworzPole }: Edytor, { miejsce, idTekstu }: Prosba) {
    zakoncz();
    const przedtem = idTekstu ? obecny(idTekstu) : null;
    if (idTekstu && !przedtem) return; // ktoś go usunął, zanim wczytał się edytor
    if (przedtem) elementy.zapamietaj(przedtem.id);
    const teraz = przedtem ?? nowyTekst(miejsce);
    const pole = otworzPole({
      ...otoczenie,
      poczatkowy: teraz,
      karetka: miejsce,
      panele: sluchacze.panele,
      poZmianie: pokaz,
      poLimicie: (przekroczony) => oglosBlad(przekroczony ? "zaDlugi" : null),
      zakoncz(escape) {
        zakoncz();
        if (escape) sluchacze.poEscape?.();
      },
    });
    pisane = { pole, teraz, przedtem, widziany: przedtem };
    odswiezNaZywo(tekst.obrys(teraz));
    if (przedtem) odswiezGotowe(tekst.obrys(przedtem));
    sluchacze.poPisaniu?.(true);
    pole.wejdz();
  }

  function pokaz(nowy: Tekst) {
    if (!pisane) return;
    const zmieniony = suma(tekst.obrys(pisane.teraz), tekst.obrys(nowy));
    pisane.teraz = nowy;
    odswiezNaZywo(zmieniony);
  }

  function zakoncz() {
    zrezygnuj();
    if (!pisane) return;
    const { pole, teraz, przedtem } = pisane;
    pisane = null; // przed zapisem, bo dopóki pole jest otwarte, płótno nie rysuje poprawianego tekstu
    pole.usun();
    odswiezNaZywo(tekst.obrys(teraz));
    const naTablicy = przedtem && obecny(przedtem.id);
    if (naTablicy) odswiezGotowe(tekst.obrys(naTablicy));
    zapisz(teraz, przedtem);
    oglosBlad(null);
    sluchacze.poPisaniu?.(false);
  }

  /** Nietknięty tekst i puste nowe pole niczego nie zmieniają. */
  function zapisz(teraz: Tekst, przedtem: Tekst | null) {
    if (przedtem && trescTekstu(teraz) === trescTekstu(przedtem)) return;
    const pusty = trescTekstu(teraz).trim() === "";
    if (przedtem && elementy.moznaZmienic(przedtem.id)) {
      if (pusty) wykonaj([[{ operacja: "usun", id: teraz.id }]]);
      // Serwer odrzuca poprawkę tekstu, który ktoś usunął, gdy ta karta nie miała połączenia albo na niego nie patrzyła.
      else wykonaj([[{ operacja: "zmien", element: teraz }]], () => dodajNowy(teraz));
    } else if (!pusty) {
      dodajNowy(teraz);
    }
  }

  /** Nowy identyfikator, bo tekst usunięty w trakcie poprawiania nie może wrócić pod dawnym. */
  function dodajNowy(napisany: Tekst) {
    wykonaj([[{ operacja: "dodaj", element: { ...napisany, id: crypto.randomUUID() } }]]);
  }

  return {
    /** Wczytuje edytor zawczasu: telefon pokazuje klawiaturę tylko wtedy, gdy pole otwiera się od razu po dotknięciu. */
    przygotuj: () => void przygotuj(),
    /** Otwiera nowe pole w miejscu kliknięcia albo podany tekst do poprawy. */
    pisz(miejsce: Punkt, poprawiany?: Tekst) {
      oglosBlad(null);
      const prosba = { miejsce, idTekstu: poprawiany?.id };
      if (edytor) return otworz(edytor, prosba);
      zaczekaj(prosba);
      void przygotuj();
    },
    /** Zapisuje to, co napisano, i zamyka pole. Jeśli dopiero czeka na wczytanie edytora, już się nie otworzy. */
    zakoncz,
    zamknijBlad: () => oglosBlad(null),
    /** Tekst w trakcie pisania do narysowania. Pusta lista, gdy pole jest zamknięte. */
    pisany: () => (pisane ? [pisane.teraz] : []),
    /** Czy ten element jest właśnie poprawiany, więc widać tylko to, co w `pisany`. */
    poprawia: (id: string) => pisane?.przedtem?.id === id,
    /** Do wywołania po każdej zmianie widoku. */
    nadaz: () => pisane?.pole.nadaz(),
    /** Do wywołania po każdej zmianie `Elementy`: ktoś mógł poprawiany tekst przesunąć albo powiększyć. */
    nadazZaZmianami() {
      const obecnie = pisane?.przedtem && obecny(pisane.przedtem.id);
      if (!pisane || !obecnie || obecnie === pisane.widziany) return;
      pisane.widziany = obecnie;
      pisane.pole.przenies(obecnie);
    },
  };
}

/** Lewy brzeg jest w miejscu kliknięcia, a środek pierwszego wiersza na jego wysokości. */
function nowyTekst({ x, y }: Punkt): Tekst {
  const wysokosc = Math.ceil(ROZMIAR * WYSOKOSC_WIERSZA);
  return {
    id: crypto.randomUUID(),
    rodzaj: "tekst",
    x,
    y: Math.round(y - wysokosc / 2),
    szerokosc: 1,
    wysokosc,
    fragmenty: [{ tekst: "", rozmiar: ROZMIAR, kolor: KOLOR }],
  };
}
