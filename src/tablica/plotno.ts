/**
 * Płótno tablicy: składa warstwy, cudze kursory, widok i narzędzia, a rysuje to, co jest w `Elementy`. Nie zna Reacta
 * ani serwera.
 */
import { utworzDzialaniaNaZaznaczeniu, type DzialanieNaZaznaczeniu } from "./dzialaniaNaZaznaczeniu";
import type { DoNarysowania, Elementy } from "./elementy";
import { nachodza, suma, type Obrys, type Odcinek, type Punkt } from "./geometria";
import type { Dzialanie } from "./historia";
import { kolorOsoby } from "./koloryOsob";
import { utworzKursory, type CudzyKursor } from "./kursory";
import { narzedzia, type NazwaNarzedzia } from "./narzedzia";
import { lapka } from "./narzedzia/lapka";
import type { Narzedzie } from "./narzedzia/narzedzie";
import { PODAZANIE, SKOK, utworzPrzejscie, wyznaczDroge, type Tempo } from "./przejscie";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";
import type { Styl } from "./rodzaje/kreska";
import { pilnujRozmiaru } from "./rozmiar";
import { MOJA_KARTA, utworzSlady } from "./slady";
import { narysujKropki } from "./tlo";
import { utworzWarstwe } from "./warstwa";
import {
  dlugoscNaTablicy,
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
import { sluchajWskaznika } from "./wskaznik";
import { utworzZaznaczenie } from "./zaznaczenie";

export interface Plotno {
  /**
   * Wybiera narzędzie i wygląd następnych kresek. Każde inne niż zaznaczanie odznacza elementy. Do pierwszego wywołania
   * płótno nie reaguje na wskaźnik.
   */
  wybierz(narzedzie: NazwaNarzedzia, styl: Styl): void;
  /** Zastępuje to, co inni właśnie rysują. `zmieniony` to obszar, w którym coś wygląda inaczej niż poprzednio. */
  pokazRuchInnych(elementy: ElementTablicy[], zmieniony: Obrys): void;
  /** Numer koloru, którym świeci mój laser. Do pierwszego wywołania 0. */
  ustawMojKolor(numer: number): void;
  /** Dopisuje część śladu lasera innej karty. `kolor` to numer koloru jej osoby. */
  pokazCudzySlad(karta: number, punkty: Punkt[], kolor: number): void;
  /** Gasi od razu ślady kart, których nie ma na liście. */
  zostawSlady(karty: number[]): void;
  pokazCudzyKursor(kursor: CudzyKursor): void;
  schowajCudzyKursor(karta: number): void;
  /** Przybliża (1) albo oddala (-1) do następnego progu, względem środka. W trakcie ruchu wskaźnikiem nic nie robi. */
  przyblizKrokiem(kierunek: 1 | -1): void;
  /**
   * Płynnie przechodzi do widoku, w którym obszar tablicy mieści się cały albo, gdy nie pozwala na to zakres przybliżenia,
   * leży na środku. Zapamiętuje widok, z którego wyrusza, chyba że jeden już pamięta. W trakcie ruchu wskaźnikiem nic nie robi
   * i zwraca false.
   */
  pokazObszar(obszar: Obrys): boolean;
  /**
   * Prowadzi widok do obszaru tak jak `pokazObszar` i trzyma go tam, także po zmianie rozmiaru okna. Kolejny obszar zastępuje
   * poprzedni. W trakcie ruchu wskaźnikiem widok stoi, a po nim dogania ostatni obszar. Null zatrzymuje widok i kończy prowadzenie.
   */
  prowadz(obszar: Obrys | null): void;
  /**
   * Płynnie wraca do zapamiętanego widoku i go zapomina. Zwraca false, gdy nie ma dokąd wrócić albo trwa ruch
   * wskaźnikiem.
   */
  wroc(): boolean;
  /** Czy trwa ruch narzędziem, które zmienia tablicę, np. rysowanie. Przesuwanie widoku się nie liczy. */
  trwaZmienianie(): boolean;
  /** Przerywa taki ruch bez śladu. Do puszczenia wskaźnika nic więcej się nie dzieje. */
  przerwijZmienianie(): void;
  /** Odznacza elementy, a gdy właśnie je przenoszę albo wybieram ramką, tylko to przerywa. Bez zaznaczenia nic nie robi. */
  odznacz(): void;
  /** Zwraca, czy zaznaczyło elementy. W trakcie ruchu wskaźnikiem nic nie robi. */
  naZaznaczeniu(dzialanie: DzialanieNaZaznaczeniu): boolean;
  usun(): void;
}

export interface Sluchacze {
  /**
   * Płótno naciśnięto. Ekran zamyka to, co ma nad nim otwarte, i zwraca true, jeśli coś zamknął: takie naciśnięcie
   * rusza narzędzie dopiero po przeciągnięciu.
   */
  zamknijOtwarte?(): boolean;
  /** Ktoś zmienił tablicę na tym płótnie. Widać to dopiero, gdy zmiany trafią do `Elementy`. */
  wykonaj(dzialanie: Dzialanie): void;
  /** To, co właśnie powstaje na tym płótnie. Pusta lista, gdy nic. */
  poRuchu?(elementy: ElementTablicy[]): void;
  /** Ruch przerwano, więc to, co w nim powstawało, nie trafi na tablicę. */
  poPorzuceniu?(elementy: ElementTablicy[]): void;
  /** Widoczny obszar tablicy: na początku i po każdej zmianie. Przejście podaje go na starcie, od razu ten docelowy, i na końcu. */
  poWidoku?(widziany: Ogladany): void;
  /** Na tym płótnie przybyła część śladu lasera. */
  poSwieceniu?(punkty: Punkt[]): void;
  /** Osoba sama rusza widok: przesuwa, przybliża, skacze albo wraca. Przychodzi przed `poWidoku` z nowym obszarem. */
  poRuszeniuWidoku?(): void;
  /** Wskaźnik ruszył się i wskazuje to miejsce tablicy. */
  poWskazaniu?(miejsce: Punkt): void;
  /** Nowe przybliżenie w procentach. Na początku jest 100. Prowadzony widok podaje od razu docelowe. */
  poProcencie?(procent: number): void;
  /** Czy coś jest zaznaczone: tylko po zmianie, a w czasie ciągnięcia ramki wybierania wcale. Na początku nie jest. */
  poCzyZaznaczono?(czy: boolean): void;
  /** Czy jest widok, do którego można wrócić. Na początku nie ma. */
  poMoznaWrocic?(mozna: boolean): void;
}

/** Bez `poczatek` widać początek tablicy w 100%. */
export function utworzPlotno(
  kontener: HTMLElement,
  elementy: Elementy,
  sluchacze: Sluchacze,
  poczatek?: ZostawionyWidok,
): Plotno {
  const widok: Widok = poczatek
    ? widokZMiejscem(poczatek, srodekEkranu(), poczatek.przyblizenie)
    : { x: 0, y: 0, przyblizenie: 1 };
  let ogloszonyProcent = 100; // tyle zakłada słuchacz, dopóki nie usłyszy o innym
  let mojRuch: ElementTablicy[] = [];
  let ruchInnych: ElementTablicy[] = [];
  /** Identyfikatory elementów, które narzędzie ukryło do końca ruchu. */
  let ukryte = new Set<string>();
  let narzedzie: Narzedzie | null = null;
  let mojKolor = 0;
  /** Widok sprzed pierwszego skoku, od którego jeszcze nie wrócono. */
  let przedSkokiem: Widok | null = null;
  /** Obszar, do którego widok jest prowadzony. */
  let prowadzonyDo: Obrys | null = null;

  const warstwaTla = utworzWarstwe(kontener, widok, narysujKropki);
  const warstwaGotowych = utworzWarstwe(kontener, widok, (ctx, obszar) =>
    narysuj(ctx, nieukryte(obszar), obszar),
  );
  /** Widok cofnięty o drogę przenoszonych elementów: w nim ich dawne miejsca wypadają tam, gdzie mają być teraz widoczne. */
  const widokPrzenoszonych = { ...widok };
  // Rysowanie setek kresek trwa dłużej niż klatka, a warstwa, której widok się przesuwa, przesuwa gotowy obraz.
  const warstwaPrzenoszonych = utworzWarstwe(kontener, widokPrzenoszonych, (ctx, obszar) => {
    const widoczne = zaznaczenie.przenoszone().filter(({ obrys }) => nachodza(obrys, obszar));
    narysuj(ctx, widoczne.map(({ element }) => element), obszar);
  });
  warstwaPrzenoszonych.pokaz(false);
  const warstwaNaZywo = utworzWarstwe(kontener, widok, (ctx, obszar, uklad) => {
    narysuj(ctx, [...ruchInnych, ...mojRuch], obszar);
    slady.narysuj(ctx);
    zaznaczenie.narysuj(ctx, obszar, uklad);
  });
  const naTablicy = (piksele: number) => dlugoscNaTablicy(widok, piksele);
  const slady = utworzSlady(warstwaNaZywo.odswiez, naTablicy);
  const zaznaczenie = utworzZaznaczenie(elementy, warstwaNaZywo.odswiez, naTablicy, (czy) =>
    sluchacze.poCzyZaznaczono?.(czy),
  );
  const warstwy = [warstwaTla, warstwaGotowych, warstwaPrzenoszonych, warstwaNaZywo];
  const kursory = utworzKursory(kontener, widok); // po warstwach, więc leżą nad rysunkiem

  const przestanPilnowac = pilnujRozmiaru(kontener, () => {
    warstwy.forEach((warstwa) => warstwa.dopasuj());
    oglosWidok();
    dogon(PODAZANIE);
  });
  const wskaznik = sluchajWskaznika(kontener, widok, {
    wybraneNarzedzie: () => narzedzie,
    zamknijOtwarte: () => sluchacze.zamknijOtwarte?.() ?? false,
    reka: lapka({ przesunWidok }),
    przerwij: () => {
      sluchacze.poPorzuceniu?.(mojRuch);
      pokazMojRuch([]);
      ukryj([]);
      przenies(null);
      zaznaczenie.przerwijWybieranie();
    },
    zatrzymajPrzejscie,
    poGescie: () => dogon(SKOK),
    przesunWidok,
    przyblizDo,
    wskazano: (miejsce) => sluchacze.poWskazaniu?.(miejsce),
  });
  const przejscie = utworzPrzejscie((posredni) => {
    Object.assign(widok, posredni);
    nadazWarstwami();
  }, () => oglosWidok());

  const dzialania = utworzDzialaniaNaZaznaczeniu({
    elementy,
    zaznaczone: zaznaczenie.zaznaczone,
    zaznacz: zaznaczenie.zaznacz,
    widocznyObszar: () => widziany(widok),
    dlugoscNaTablicy: naTablicy,
    wykonaj: (listy) => sluchacze.wykonaj(listy),
  });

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
    if (!prowadzonyDo || wskaznik.trwaRuch()) return;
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

  function zapamietaj(miejsce: Widok | null) {
    przedSkokiem = miejsce;
    sluchacze.poMoznaWrocic?.(miejsce !== null);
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

  /** Po tym, jak osoba przesunęła albo przybliżyła widok. */
  function poRuchuOsoby() {
    nadazWarstwami();
    sluchacze.poRuszeniuWidoku?.();
    oglosWidok();
  }

  function nadazWarstwami() {
    warstwaTla.nadaz();
    warstwaGotowych.nadaz();
    // Pustej warstwy nie ruszamy, bo kopiowanie pustego obrazu kosztuje tyle samo. Nadąży przy następnym rysowaniu.
    const pusta = mojRuch.length === 0 && ruchInnych.length === 0 && !slady.swieca() && zaznaczenie.puste();
    if (!pusta) warstwaNaZywo.nadaz();
    kursory.nadaz();
  }

  function pokazMojRuch(ruch: ElementTablicy[], zmieniony?: Obrys) {
    mojRuch = ruch;
    warstwaNaZywo.odswiez(zmieniony);
    sluchacze.poRuchu?.(ruch);
  }

  function nieukryte(obszar: Obrys): ElementTablicy[] {
    return elementy.wObszarze(obszar).filter(({ id }) => !ukryte.has(id));
  }

  /** Od nowa rysuje się tylko okolica elementów, które właśnie zniknęły albo wróciły. */
  function ukryj(identyfikatory: string[]) {
    const poprzednie = ukryte;
    ukryte = new Set(identyfikatory);
    const zmienione = [
      ...identyfikatory.filter((id) => !poprzednie.has(id)),
      ...[...poprzednie].filter((id) => !ukryte.has(id)),
    ];
    // Obecne miejsca, bo w trakcie ruchu ktoś mógł te elementy przesunąć albo usunąć.
    const obrysy = zmienione.flatMap((id) => elementy.znajdz(id)?.obrys ?? []);
    if (obrysy.length > 0) warstwaGotowych.odswiez(obrysy.reduce(suma));
  }

  function przenies(droga: Odcinek | null) {
    const trwalo = zaznaczenie.przenosi();
    if (!trwalo && !droga) return;
    zaznaczenie.przenies(droga);
    if (droga) Object.assign(widokPrzenoszonych, { ...widok, x: widok.x - droga.dx, y: widok.y - droga.dy });
    if (trwalo && droga) {
      warstwaPrzenoszonych.nadaz();
      return;
    }
    ukryj(zaznaczenie.przenoszone().map(({ element }) => element.id));
    warstwaPrzenoszonych.pokaz(droga !== null);
    if (droga) warstwaPrzenoszonych.odswiez();
  }

  elementy.poZmianie = ({ nowe, zmienione }: DoNarysowania) => {
    if (nowe.size > 0) {
      warstwaGotowych.dorysuj((ctx, obszar) =>
        narysuj(ctx, nieukryte(obszar).filter((element) => nowe.has(element)), obszar),
      );
    }
    zmienione.forEach((obszar) => warstwaGotowych.odswiez(obszar));
    zaznaczenie.nadaz().forEach((miejsce) => warstwaPrzenoszonych.odswiez(miejsce));
  };

  return {
    wybierz(nazwa, styl) {
      if (nazwa !== "zaznaczanie") {
        if (!zaznaczenie.puste()) wskaznik.przerwijZmienianie();
        zaznaczenie.zaznacz([]);
      }
      narzedzie = narzedzia[nazwa]({
        styl,
        dlugoscNaTablicy: naTablicy,
        trafione: (punkt, promien) => elementy.trafione(punkt, promien),
        pokazNaZywo: pokazMojRuch,
        ukryj,
        zaznacz: zaznaczenie.zaznacz,
        przelacz: zaznaczenie.przelacz,
        zaznaczony: zaznaczenie.zaznaczony,
        wRamce: zaznaczenie.obejmuje,
        wybieraj: zaznaczenie.wybieraj,
        przenies,
        przenoszone: () => zaznaczenie.przenoszone().map(({ element }) => element),
        swiec(punkty) {
          slady.dodaj(MOJA_KARTA, punkty, kolorOsoby(mojKolor));
          sluchacze.poSwieceniu?.(punkty);
        },
        przesunWidok,
        wykonaj: (listy) => sluchacze.wykonaj(listy),
      });
      wskaznik.pokazKursor();
    },
    pokazRuchInnych(ruch, zmieniony) {
      ruchInnych = ruch;
      warstwaNaZywo.odswiez(zmieniony);
    },
    ustawMojKolor(numer) {
      mojKolor = numer;
    },
    pokazCudzySlad: (karta, punkty, kolor) => slady.dodaj(karta, punkty, kolorOsoby(kolor)),
    zostawSlady: slady.zostawTylko,
    pokazCudzyKursor: kursory.pokaz,
    schowajCudzyKursor: kursory.schowaj,
    przyblizKrokiem(kierunek) {
      const prog = nastepnyProg(procent(widok), kierunek);
      if (wskaznik.trwaRuch() || prog === undefined) return;
      zatrzymajPrzejscie();
      przyblizDo(prog / 100, srodekEkranu());
    },
    pokazObszar(obszar) {
      if (wskaznik.trwaRuch()) return false;
      skocz(widokObszaru(obszar));
      return true;
    },
    prowadz(obszar) {
      const tempo = prowadzonyDo ? PODAZANIE : SKOK;
      prowadzonyDo = obszar;
      if (obszar) dogon(tempo);
      else zatrzymajPrzejscie();
    },
    wroc() {
      if (wskaznik.trwaRuch() || !przedSkokiem) return false;
      skocz(przedSkokiem);
      zapamietaj(null);
      return true;
    },
    trwaZmienianie: wskaznik.trwaZmienianie,
    przerwijZmienianie: wskaznik.przerwijZmienianie,
    odznacz() {
      if (zaznaczenie.puste()) return;
      if (wskaznik.trwaZmienianie()) wskaznik.przerwijZmienianie();
      else zaznaczenie.zaznacz([]);
    },
    naZaznaczeniu: (dzialanie) => !wskaznik.trwaRuch() && dzialania[dzialanie](),
    usun() {
      elementy.poZmianie = undefined;
      przejscie.zatrzymaj();
      slady.usun();
      wskaznik.usun();
      przestanPilnowac();
      warstwy.forEach((warstwa) => warstwa.usun());
      kursory.usun();
    },
  };
}

function narysuj(ctx: CanvasRenderingContext2D, elementy: ElementTablicy[], obszar: Obrys) {
  for (const element of elementy) rodzajElementu(element).narysuj(ctx, element, obszar);
}
