/** Gotowe elementy tablicy w pamięci przeglądarki, od najniższego do najwyższego. Zmieniają się tylko przez `wykonaj`. */
import { nachodza, otoczenie, suma, type Obrys, type Punkt } from "./geometria";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";

/** Jedna operacja z listy zmian opisanej w PROTOKOL.md serwera. */
export type Zmiana =
  | { operacja: "dodaj" | "zmien"; element: ElementTablicy }
  | { operacja: "usun"; id: string };

/** Co po zmianach trzeba narysować. */
export interface DoNarysowania {
  /** Elementy, których nie było. Leżą nad pozostałymi, więc wystarczy je dorysować. */
  nowe: Set<ElementTablicy>;
  /** Obszar, który trzeba narysować od nowa, bo coś się w nim zmieniło lub zniknęło. */
  zmieniony: Obrys | null;
}

export class Elementy {
  // Map pamięta kolejność dodania, a podmiana elementu jej nie rusza: tak samo układa je serwer.
  private wpisy = new Map<string, { element: ElementTablicy; obrys: Obrys }>();

  wykonaj(zmiany: Zmiana[]): DoNarysowania {
    const nowe = new Set<ElementTablicy>();
    const zmienione: Obrys[] = [];
    for (const zmiana of zmiany) {
      const id = zmiana.operacja === "usun" ? zmiana.id : zmiana.element.id;
      const poprzedni = this.wpisy.get(id);
      if (poprzedni) zmienione.push(poprzedni.obrys);
      if (zmiana.operacja === "usun") {
        this.wpisy.delete(id);
      } else {
        const { element } = zmiana;
        const obrys = rodzajElementu(element).obrys(element);
        this.wpisy.set(id, { element, obrys });
        if (poprzedni) zmienione.push(obrys);
        else nowe.add(element);
      }
    }
    return { nowe, zmieniony: zmienione.length > 0 ? zmienione.reduce(suma) : null };
  }

  wObszarze(obszar: Obrys): ElementTablicy[] {
    const wynik: ElementTablicy[] = [];
    for (const { element, obrys } of this.wpisy.values()) {
      if (nachodza(obrys, obszar)) wynik.push(element);
    }
    return wynik;
  }

  trafione(punkt: Punkt, promien: number): ElementTablicy[] {
    return this.wObszarze(otoczenie(punkt, promien)).filter((element) =>
      rodzajElementu(element).trafiony(element, punkt, promien),
    );
  }
}
