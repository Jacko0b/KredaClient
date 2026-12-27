/**
 * Ruch widoku: dokąd i kiedy rusza się widok, na prośbę osoby albo za prowadzeniem, i dokąd można wrócić. Tylko ten plik
 * zmienia widok płótna i ogłasza, co widać.
 */
import type { Obrys, Punkt } from "./geometria";
import { PODAZANIE, SKOK, utworzPrzejscie, wyznaczDroge, type Tempo } from "./przejscie";
import {
  nastepnyProg,
  obszarNaTablicy,
  procent,
  przybliz,
  tenSamWidok,
  widokNaObszar,
  widokZMiejscem,
  type Ogladany,
  type Widok,
  type ZostawionyWidok,
} from "./widok";

export interface SluchaczeWidoku {
  /** Widoczny obszar tablicy: na początku i po każdej zmianie. Przejście podaje go na starcie, od razu ten docelowy, i na końcu. */
  poWidoku?(widziany: Ogladany): void;
  /** Osoba sama rusza widok: przesuwa, przybliża, skacze albo wraca. Przychodzi przed `poWidoku` z nowym obszarem. */
  poRuszeniuWidoku?(): void;
  /** Nowe przybliżenie w procentach. Na początku jest 100. Prowadzony widok podaje od razu docelowe. */
  poProcencie?(procent: number): void;
  /** Czy jest widok, do którego można wrócić. Na początku nie ma. */
  poMoznaWrocic?(mozna: boolean): void;
}

interface Otoczenie {
  /** Widok się zmienił, więc to, co leży na płótnie, ma za nim nadążyć. */
  nadaz(): void;
  /** Czy trwa ruch wskaźnikiem. Widok nie rusza się wtedy sam. */
  trwaRuch(): boolean;
}

/** Bez `poczatek` widać początek tablicy w 100%. */
export function utworzRuchWidoku(
  kontener: HTMLElement,
  sluchacze: SluchaczeWidoku,
  { nadaz, trwaRuch }: Otoczenie,
  poczatek?: ZostawionyWidok,
) {
  const widok: Widok = poczatek
    ? widokZMiejscem(poczatek, srodekEkranu(), poczatek.przyblizenie)
    : { x: 0, y: 0, przyblizenie: 1 };
  let ogloszonyProcent = 100; // tyle zakłada słuchacz, dopóki nie usłyszy o innym
  /** Widok sprzed pierwszego skoku, od którego jeszcze nie wrócono. */
  let przedSkokiem: Widok | null = null;
  /** Obszar, do którego widok jest prowadzony. */
  let prowadzonyDo: Obrys | null = null;
  const przejscie = utworzPrzejscie((posredni) => {
    Object.assign(widok, posredni);
    nadaz();
  }, () => oglosWidok());

  function srodekEkranu(): Punkt {
    return { x: kontener.clientWidth / 2, y: kontener.clientHeight / 2 };
  }

  function widziany(wWidoku: Widok): Ogladany {
    const ekran = { x0: 0, y0: 0, x1: kontener.clientWidth, y1: kontener.clientHeight };
    // Ekran w pikselach CSS, więc bez gęstości ekranu.
    return { ...obszarNaTablicy(wWidoku, 1, ekran), przyblizenie: wWidoku.przyblizenie };
  }

  function oglosWidok(ogloszony = widok) {
    sluchacze.poWidoku?.(widziany(ogloszony));
    if (procent(ogloszony) === ogloszonyProcent) return;
    ogloszonyProcent = procent(ogloszony);
    sluchacze.poProcencie?.(ogloszonyProcent);
  }

  function zapamietaj(miejsce: Widok | null) {
    przedSkokiem = miejsce;
    sluchacze.poMoznaWrocic?.(miejsce !== null);
  }

  function zatrzymajPrzejscie() {
    if (przejscie.zatrzymaj()) oglosWidok();
  }

  function przejdzDo(cel: Widok, tempo: Tempo) {
    if (!przedSkokiem) zapamietaj({ ...widok });
    przejscie.zacznij(wyznaczDroge({ ...widok }, cel, srodekEkranu()), tempo);
  }

  /** Widok, który pokazuje cały obszar na tym ekranie. */
  function widokObszaru(obszar: Obrys): Widok {
    return widokNaObszar(obszar, kontener.clientWidth, kontener.clientHeight);
  }

  /** Prowadzi widok do obszaru, za którym ma iść, chyba że już tam jest albo właśnie tam zmierza. */
  function dogon(tempo: Tempo) {
    if (!prowadzonyDo || trwaRuch()) return;
    const cel = widokObszaru(prowadzonyDo);
    if (tenSamWidok(cel, przejscie.cel() ?? widok)) return;
    oglosWidok(cel); // z procentem, bo zanim to przejście się skończy, zwykle zaczyna się następne
    przejdzDo(cel, tempo);
  }

  /** Przejście, które wybrała osoba. */
  function skocz(cel: Widok) {
    sluchacze.poRuszeniuWidoku?.();
    sluchacze.poWidoku?.(widziany(cel)); // o kawałki celu prosimy od razu, a o te po drodze wcale
    przejdzDo(cel, SKOK);
  }

  /** Po tym, jak osoba przesunęła albo przybliżyła widok. */
  function poRuchuOsoby() {
    nadaz();
    sluchacze.poRuszeniuWidoku?.();
    oglosWidok();
  }

  function przesunWidok(dx: number, dy: number) {
    if (dx === 0 && dy === 0) return; // naciśnięta łapka jeszcze nie ruszyła tablicy
    widok.x += dx;
    widok.y += dy;
    poRuchuOsoby();
  }

  function przyblizDo(przyblizenie: number, naEkranie: Punkt) {
    if (przybliz(widok, przyblizenie, naEkranie)) poRuchuOsoby();
  }

  return {
    /** Zawsze ten sam obiekt z obecnym widokiem. Inne pliki tylko go czytają. */
    widok: widok as Readonly<Widok>,
    widocznyObszar: () => widziany(widok),
    przesunWidok,
    przyblizDo,
    zatrzymajPrzejscie,
    /** Do wywołania po ruchu wskaźnikiem: prowadzony widok, który w jego trakcie stał, dogania swój obszar. */
    poGescie: () => dogon(SKOK),
    /** Do wywołania po zmianie rozmiaru kontenera. */
    poZmianieRozmiaru() {
      oglosWidok();
      dogon(PODAZANIE);
    },
    przyblizKrokiem(kierunek: 1 | -1) {
      const prog = nastepnyProg(procent(widok), kierunek);
      if (trwaRuch() || prog === undefined) return;
      zatrzymajPrzejscie();
      przyblizDo(prog / 100, srodekEkranu());
    },
    pokazObszar(obszar: Obrys): boolean {
      if (trwaRuch()) return false;
      skocz(widokObszaru(obszar));
      return true;
    },
    prowadz(obszar: Obrys | null) {
      const tempo = prowadzonyDo ? PODAZANIE : SKOK;
      prowadzonyDo = obszar;
      if (obszar) dogon(tempo);
      else zatrzymajPrzejscie();
    },
    wroc(): boolean {
      if (trwaRuch() || !przedSkokiem) return false;
      skocz(przedSkokiem);
      zapamietaj(null);
      return true;
    },
    /** Przerywa przejście bez ogłaszania, gdzie widok stanął. */
    usun: () => void przejscie.zatrzymaj(),
  };
}
