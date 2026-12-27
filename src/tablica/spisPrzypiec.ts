/** Spis strzałek według elementów, do których są przypięte. Dzięki niemu ruch celu nie wymaga przeglądania wszystkich. */
import { celePrzypiec } from "./przypiecia";
import type { ElementTablicy } from "./rodzaje";

export class SpisPrzypiec {
  private strzalkiCelu = new Map<string, Set<string>>();

  dodaj(element: ElementTablicy) {
    for (const cel of celePrzypiec(element)) {
      const strzalki = this.strzalkiCelu.get(cel);
      if (strzalki) strzalki.add(element.id);
      else this.strzalkiCelu.set(cel, new Set([element.id]));
    }
  }

  /** Element musi mieć te same przypięcia, co przy dodawaniu. */
  usun(element: ElementTablicy) {
    for (const cel of celePrzypiec(element)) {
      const strzalki = this.strzalkiCelu.get(cel);
      strzalki?.delete(element.id);
      if (strzalki?.size === 0) this.strzalkiCelu.delete(cel);
    }
  }

  /** Identyfikatory strzałek przypiętych do któregokolwiek z podanych elementów. */
  przypieteDo(cele: string[]): Set<string> {
    const wynik = new Set<string>();
    for (const cel of cele) this.strzalkiCelu.get(cel)?.forEach((id) => wynik.add(id));
    return wynik;
  }
}
