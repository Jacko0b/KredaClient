/**
 * Moje działania z tej karty, które można cofnąć i ponowić. Cofnięcie to zwykła zmiana odwrotna, więc historia nie zna
 * rodzajów elementów. O serwerze wie tylko tyle, że może odrzucić listę, a wtedy liczy się stan sprzed jej wysłania.
 */
import { zmieniaObecny, type Elementy, type Lista, type MojaZmiana } from "./elementy";

/** Jedno działanie to czasem kilka list zmian: bardzo długa kreska nie mieści się w jednej wiadomości. */
export type Dzialanie = MojaZmiana[][];

export interface OtoczenieHistorii {
  /** Wykonuje jedną listę zmian. O jej odrzuceniu, choćby natychmiastowym, historia dowiaduje się z `odrzucono`. */
  wykonaj(lista: Lista): void;
  /** Woła się tylko wtedy, gdy któraś z odpowiedzi jest inna niż poprzednio. Na początku obie to „nie”. */
  poZmianie(moznaCofnac: boolean, moznaPonowic: boolean): void;
}

/** Lista z działania, które serwer przyjmuje lub odrzuca niezależnie od pozostałych. */
interface Czesc {
  /** Numer działania. Późniejsze ma większy. */
  dzialanie: number;
  /** Co zrobić, gdy serwer nie przyjmie samego wykonania. */
  poOdrzuceniu?: () => void;
  /** Wykonanie, a po nim na zmianę cofnięcia i ponowienia, bez odrzuconych. O stanie części mówi ostatni krok. */
  kroki: Krok[];
}

interface Krok {
  idListy: string;
  odwrotne: MojaZmiana[];
  cofa: boolean;
  /** Numer najnowszego działania w chwili tego kroku. Cofniętej części nie da się ponowić, gdy przybyło następne. */
  najnowsze: number;
}

export class Historia {
  /** Od najstarszej. */
  private czesci: Czesc[] = [];
  private najnowsze = 0;
  private zgloszone = { cofnac: false, ponowic: false };
  private readonly elementy: Elementy;
  private readonly otoczenie: OtoczenieHistorii;

  constructor(elementy: Elementy, otoczenie: OtoczenieHistorii) {
    this.elementy = elementy;
    this.otoczenie = otoczenie;
  }

  /** `poOdrzuceniu` woła się po odrzuceniu każdej listy z działania, chyba że osoba zdążyła je cofnąć. */
  wykonaj(dzialanie: Dzialanie, poOdrzuceniu?: () => void) {
    this.najnowsze++;
    for (const zmiany of dzialanie) {
      const czesc: Czesc = { dzialanie: this.najnowsze, poOdrzuceniu, kroki: [] };
      this.czesci.push(czesc);
      this.zrobKrok(czesc, zmiany, false);
    }
    this.zglos();
  }

  cofnij() {
    this.odwrocPierwszeDzialanie(this.czesci.filter(moznaCofnac).reverse());
  }

  ponow() {
    this.odwrocPierwszeDzialanie(this.czesci.filter((czesc) => this.moznaPonowic(czesc)));
  }

  /**
   * Serwer nie przyjął listy. Bez pierwszego kroku części w ogóle nie było, a bez późniejszego jest taka jak przed nim. Gdy
   * krok zmieniał element, powtórka też by się nie udała, bo tego elementu już nie ma, więc część znika z historii.
   */
  odrzucono(idListy: string) {
    const czesc = this.czesci.find(({ kroki }) => kroki.some((krok) => krok.idListy === idListy));
    if (!czesc) return;
    const numer = czesc.kroki.findIndex((krok) => krok.idListy === idListy);
    if (numer === 0 || zmienialElement(czesc.kroki[numer])) this.czesci = this.czesci.filter((inna) => inna !== czesc);
    else czesc.kroki = czesc.kroki.filter((krok) => krok.idListy !== idListy);
    this.zglos();
    if (numer === 0 && moznaCofnac(czesc)) czesc.poOdrzuceniu?.();
  }

  /** Odwraca te z podanych części, które należą do tego samego działania co pierwsza. */
  private odwrocPierwszeDzialanie(czesci: Czesc[]) {
    for (const czesc of czesci.filter(({ dzialanie }) => dzialanie === czesci[0].dzialanie)) {
      const { odwrotne, cofa } = ostatniKrok(czesc);
      this.zrobKrok(czesc, odwrotne, !cofa);
    }
    this.zglos();
  }

  /** Krok, w którym nie ma już czego zmienić, zostaje w historii, ale niczego nie wysyła. */
  private zrobKrok(czesc: Czesc, zmiany: MojaZmiana[], cofa: boolean) {
    const lista = { id: crypto.randomUUID(), zmiany: this.elementy.wykonalne(zmiany) };
    const odwrotne = this.elementy.odwroc(lista); // przed wykonaniem, bo zależy od obecnego stanu
    czesc.kroki.push({ idListy: lista.id, odwrotne, cofa, najnowsze: this.najnowsze });
    if (lista.zmiany.length > 0) this.otoczenie.wykonaj(lista);
  }

  private moznaPonowic(czesc: Czesc): boolean {
    const { cofa, najnowsze } = ostatniKrok(czesc);
    return cofa && najnowsze === this.najnowsze;
  }

  /** Bez porównania każda kreska odświeżałaby ekran, choć przyciski się nie zmieniają. */
  private zglos() {
    const cofnac = this.czesci.some(moznaCofnac);
    const ponowic = this.czesci.some((czesc) => this.moznaPonowic(czesc));
    if (cofnac === this.zgloszone.cofnac && ponowic === this.zgloszone.ponowic) return;
    this.zgloszone = { cofnac, ponowic };
    this.otoczenie.poZmianie(cofnac, ponowic);
  }
}

function ostatniKrok({ kroki }: Czesc): Krok {
  return kroki[kroki.length - 1];
}

/** Odwrotnością zmiany elementu, który jest na tablicy, jest też taka zmiana. */
function zmienialElement({ odwrotne }: Krok): boolean {
  return odwrotne.some(zmieniaObecny);
}

function moznaCofnac(czesc: Czesc): boolean {
  return !ostatniKrok(czesc).cofa;
}
