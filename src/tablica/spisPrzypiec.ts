/** Spis strzałek według elementów, do których są przypięte. Dzięki niemu ruch celu nie wymaga przeglądania wszystkich. */
export class SpisPrzypiec {
  private strzalkiCelu = new Map<string, Set<string>>();

  dodaj(strzalka: string, cele: string[]) {
    for (const cel of cele) {
      const strzalki = this.strzalkiCelu.get(cel);
      if (strzalki) strzalki.add(strzalka);
      else this.strzalkiCelu.set(cel, new Set([strzalka]));
    }
  }

  /** Cele muszą być te same, co przy dodawaniu. */
  usun(strzalka: string, cele: string[]) {
    for (const cel of cele) {
      const strzalki = this.strzalkiCelu.get(cel);
      strzalki?.delete(strzalka);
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
