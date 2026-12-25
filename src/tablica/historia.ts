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
  /** Woła się tylko wtedy, gdy któraś z odpowiedzi jest inna niż poprzednio. Na początku obie to „nie”. */
  poZmianie(moznaCofnac: boolean, moznaPonowic: boolean): void;
}

export class Historia {
  private doCofniecia: Dzialanie[] = [];
  private doPonowienia: Dzialanie[] = [];
  private zgloszone = { cofnac: false, ponowic: false };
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
    this.zglos();
  }

  /** Bez porównania każda kreska odświeżałaby ekran, choć przyciski się nie zmieniają. */
  private zglos() {
    const cofnac = this.doCofniecia.length > 0;
    const ponowic = this.doPonowienia.length > 0;
    if (cofnac === this.zgloszone.cofnac && ponowic === this.zgloszone.ponowic) return;
    this.zgloszone = { cofnac, ponowic };
    this.otoczenie.poZmianie(cofnac, ponowic);
  }
}
