/**
 * Moje działania z tej karty, które można cofnąć i ponowić. Cofnięcie to zwykła zmiana odwrotna, więc historia nie zna
 * rodzajów elementów ani serwera.
 */
import type { Elementy, MojaZmiana } from "./elementy";

/** Jedno działanie to czasem kilka list zmian: bardzo długa kreska nie mieści się w jednej wiadomości. */
export type Dzialanie = MojaZmiana[][];

export interface OtoczenieHistorii {
  /** Wykonuje jedną listę zmian. */
  wykonaj(zmiany: MojaZmiana[]): void;
  /** Woła się po każdym działaniu, cofnięciu i ponowieniu. */
  poZmianie(moznaCofnac: boolean, moznaPonowic: boolean): void;
}

export class Historia {
  private doCofniecia: Dzialanie[] = [];
  private doPonowienia: Dzialanie[] = [];
  private readonly elementy: Elementy;
  private readonly otoczenie: OtoczenieHistorii;

  constructor(elementy: Elementy, otoczenie: OtoczenieHistorii) {
    this.elementy = elementy;
    this.otoczenie = otoczenie;
  }

  wykonaj(dzialanie: Dzialanie) {
    this.doPonowienia = [];
    this.zrob(dzialanie, this.doCofniecia);
  }

  cofnij() {
    const dzialanie = this.doCofniecia.pop();
    if (dzialanie) this.zrob(dzialanie, this.doPonowienia);
  }

  ponow() {
    const dzialanie = this.doPonowienia.pop();
    if (dzialanie) this.zrob(dzialanie, this.doCofniecia);
  }

  /** Wykonuje działanie, a odwrotne do niego odkłada na wskazany stos. */
  private zrob(dzialanie: Dzialanie, naStos: Dzialanie[]) {
    const odwrotne = dzialanie.map((zmiany) => {
      const odwrotna = this.elementy.odwroc(zmiany); // przed wykonaniem, bo zależy od obecnego stanu
      this.otoczenie.wykonaj(zmiany);
      return odwrotna;
    });
    naStos.push(odwrotne.reverse());
    this.otoczenie.poZmianie(this.doCofniecia.length > 0, this.doPonowienia.length > 0);
  }
}
