/**
 * Działania na zaznaczeniu, wspólne dla skrótów i panelu zaznaczenia: usuwanie, kopiowanie, wklejanie, powielanie, zmiana
 * kolejności i zaznaczanie tego, co widać. Schowek to pamięć otwartej tablicy. O schowku systemu wie tylko schowek.ts.
 */
import type { Elementy } from "./elementy";
import { otoczenie, srodek, suma, zawiera, type Obrys, type Odcinek } from "./geometria";
import type { Dzialanie } from "./historia";
import { zInnymiCelami } from "./przypiecia";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";

/** O tyle pikseli ekranu w prawo i w dół od wzoru leży kopia. */
export const ODSTEP_KOPII = 24;

export interface OtoczenieDzialan {
  elementy: Elementy;
  /** Od najniższego do najwyższego. */
  zaznaczone(): ElementTablicy[];
  /** Pomija te, których nie ma na tablicy. */
  zaznacz(identyfikatory: string[]): void;
  widocznyObszar(): Obrys;
  dlugoscNaTablicy(piksele: number): number;
  /** Musi od razu nanieść zmiany na `elementy`, a odrzuconej listy na nich nie zostawić. */
  wykonaj(dzialanie: Dzialanie): void;
}

export type DzialanieNaZaznaczeniu = Exclude<keyof ReturnType<typeof utworzDzialaniaNaZaznaczeniu>, "kopiuj">;

/** Każde działanie poza `kopiuj` zwraca, czy zaznaczyło elementy. */
export function utworzDzialaniaNaZaznaczeniu({
  elementy, zaznaczone, zaznacz, widocznyObszar, dlugoscNaTablicy, wykonaj,
}: OtoczenieDzialan) {
  /** Po wklejeniu trzyma wklejone kopie, więc następne wklejenie liczy się od nich. */
  let schowek: ElementTablicy[] = [];

  function odstepKopii(): Odcinek {
    const bok = Math.round(dlugoscNaTablicy(ODSTEP_KOPII));
    return { dx: bok, dy: bok };
  }

  /** Obok schowka, a gdy tam nie byłoby go widać, na środku ekranu. */
  function drogaWklejenia(): Odcinek {
    const obok = odstepKopii();
    const wzor = srodek(schowek.map((element) => rodzajElementu(element).obrys(element)).reduce(suma));
    const ekran = widocznyObszar();
    if (zawiera(ekran, otoczenie({ x: wzor.x + obok.dx, y: wzor.y + obok.dy }, 0))) return obok;
    const cel = srodek(ekran);
    return { dx: Math.round(cel.x - wzor.x), dy: Math.round(cel.y - wzor.y) };
  }

  /**
   * Dodaje nad resztą kopie w tej samej kolejności co wzory i je zaznacza. Null, gdy lista została od razu odrzucona, bo
   * nie mieści się w wiadomości. Zaznaczenie zostaje wtedy bez zmian. Kopia strzałki jest przypięta do kopii swojego celu,
   * a gdy tej nie ma, jej koniec jest wolny.
   */
  function wstawKopie(wzory: ElementTablicy[], { dx, dy }: Odcinek): ElementTablicy[] | null {
    // Wzór z serwera ma też pola spoza typu, np. kolejność i wersję. Mogą zostać w kopii, bo serwer nadaje własne.
    const idKopii = new Map(wzory.map(({ id }) => [id, crypto.randomUUID()]));
    const kopie = wzory.map((wzor) => {
      const przypieta = zInnymiCelami(wzor, (cel) => idKopii.get(cel));
      return { ...rodzajElementu(wzor).przesun(przypieta, dx, dy), id: idKopii.get(wzor.id)! };
    });
    wykonaj([kopie.map((element) => ({ operacja: "dodaj", element }))]);
    if (!kopie.every(({ id }) => elementy.znajdz(id))) return null;
    zaznacz(kopie.map(({ id }) => id));
    return kopie;
  }

  /** Każdy element trafia za poprzedni, więc o wzajemnej kolejności decyduje kolejność listy. */
  function przestaw(operacja: "naWierzch" | "podSpod", przestawiane: ElementTablicy[]) {
    if (przestawiane.length > 0) wykonaj([przestawiane.map(({ id }) => ({ operacja, id }))]);
  }

  return {
    usunZaznaczone() {
      const usuwane = zaznaczone().map(({ id }) => id);
      if (usuwane.length === 0) return false;
      wykonaj([usuwane.map((id) => ({ operacja: "usun", id }))]);
      zaznacz(usuwane); // za duża lista została od razu odrzucona, więc elementy wróciły, ale już niezaznaczone
      return false;
    },
    /** Zwraca, czy było co skopiować. */
    kopiuj() {
      const kopiowane = zaznaczone();
      if (kopiowane.length > 0) schowek = kopiowane;
      return kopiowane.length > 0;
    },
    wklej() {
      if (schowek.length === 0) return false;
      const kopie = wstawKopie(schowek, drogaWklejenia());
      if (kopie) schowek = kopie;
      return kopie !== null;
    },
    powiel() {
      const wzory = zaznaczone();
      return wzory.length > 0 && wstawKopie(wzory, odstepKopii()) !== null;
    },
    naWierzch() {
      przestaw("naWierzch", zaznaczone());
      return false;
    },
    podSpod() {
      przestaw("podSpod", zaznaczone().reverse());
      return false;
    },
    zaznaczWidoczne() {
      const widoczne = elementy.wObszarze(widocznyObszar());
      if (widoczne.length > 0) zaznacz(widoczne.map(({ id }) => id));
      return widoczne.length > 0;
    },
  };
}
