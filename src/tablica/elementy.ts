/** Gotowe elementy tablicy w pamięci przeglądarki, od najniższego do najwyższego. Zmieniają się tylko przez `wykonaj`. */
import { nachodza, otoczenie, suma, type Obrys, type Punkt } from "./geometria";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";

/** Jedna operacja z listy zmian opisanej w PROTOKOL.md serwera. */
export type Zmiana =
  | { operacja: "dodaj" | "zmien"; element: ElementTablicy }
  | { operacja: "usun"; id: string };

export class Elementy {
  // Map pamięta kolejność dodania, a podmiana elementu jej nie rusza: tak samo układa je serwer.
  private wpisy = new Map<string, { element: ElementTablicy; obrys: Obrys }>();

  /** Zwraca obszar, który po zmianach wygląda inaczej, albo null, gdy nic się nie zmieniło. */
  wykonaj(zmiany: Zmiana[]): Obrys | null {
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
        zmienione.push(obrys);
      }
    }
    return zmienione.length > 0 ? zmienione.reduce(suma) : null;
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
