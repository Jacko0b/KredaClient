/**
 * Płótno tablicy: składa warstwy, cudze kursory, ruch widoku i narzędzia, a rysuje to, co jest w `Elementy`. Nie zna
 * Reacta ani serwera.
 */
import { utworzBitmapy, type PobierzObraz } from "./bitmapy";
import { utworzCzcionke } from "./czcionka";
import { zmianyKsztaltow, type ZmianaCzesci } from "./czesciKsztaltow";
import { ODSTEP_KOPII, utworzDzialaniaNaZaznaczeniu, type DzialanieNaZaznaczeniu } from "./dzialaniaNaZaznaczeniu";
import type { DoNarysowania, Elementy } from "./elementy";
import { nachodza, suma, type Obrys, type Punkt } from "./geometria";
import { zmianyGrotow, type WspolneGroty } from "./groty";
import type { Dzialanie } from "./historia";
import { kolorOsoby } from "./koloryOsob";
import { utworzKursory, type CudzyKursor } from "./kursory";
import { obrazNaSrodku, type PlikObrazu } from "./miejsceObrazu";
import { narzedzia, type NazwaNarzedzia } from "./narzedzia";
import { lapka } from "./narzedzia/lapka";
import type { Narzedzie } from "./narzedzia/narzedzie";
import { utworzPisanie, type SluchaczePisania } from "./pisanie";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";
import type { Czesci, StylKsztaltu } from "./rodzaje/ksztalt";
import type { Zasoby } from "./rodzaje/rodzaj";
import type { Groty } from "./rodzaje/strzalka";
import { jestTekstem } from "./rodzaje/tekst";
import { pilnujRozmiaru } from "./rozmiar";
import { utworzRuchWidoku, type SluchaczeWidoku } from "./ruchWidoku";
import { MOJA_KARTA, utworzSlady } from "./slady";
import { narysujKropki } from "./tlo";
import { utworzWarstwe } from "./warstwa";
import { dlugoscNaTablicy, ukladWidoku, type ZostawionyWidok } from "./widok";
import { sluchajWskaznika } from "./wskaznik";
import { utworzZaznaczenie } from "./zaznaczenie";

export interface Plotno {
  /**
   * Wybiera narzędzie i styl tego, co nim powstanie. Każde inne niż zaznaczanie odznacza elementy. Do pierwszego wywołania
   * płótno nie reaguje na wskaźnik.
   */
  wybierz(narzedzie: NazwaNarzedzia, styl: StylKsztaltu): void;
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
  /** Odznacza elementy, a gdy właśnie je przenoszę, skaluję albo wybieram ramką, tylko to przerywa. Bez zaznaczenia nic nie robi. */
  odznacz(): void;
  /** Zwraca, czy zaznaczyło elementy. W trakcie ruchu wskaźnikiem nic nie robi. */
  naZaznaczeniu(dzialanie: DzialanieNaZaznaczeniu): boolean;
  /** Daje takie groty wszystkim zaznaczonym liniom i strzałkom. W trakcie ruchu wskaźnikiem nic nie robi. */
  zmienGroty(groty: Groty): void;
  /** Zmienia kolory zaznaczonych kształtów. W trakcie ruchu wskaźnikiem nic nie robi. */
  zmienKsztalty(zmiana: ZmianaCzesci): void;
  /** Zapamiętuje zaznaczone elementy do wklejenia. Zwraca, czy było co. W trakcie ruchu wskaźnikiem nic nie robi. */
  kopiuj(): boolean;
  /**
   * Kładzie na środku ekranu obraz, którego plik serwer już ma, i zaznacza go, chyba że osoba zajęła się w tym czasie czymś
   * innym. `ktory` liczy od zera obrazy dodawane razem: każdy następny leży trochę dalej.
   */
  wstawObraz(obraz: PlikObrazu, ktory: number): void;
  /** Próbuje jeszcze raz pobrać obrazy, których się nie udało. */
  ponowObrazy(): void;
  /** Osoba przeczytała, dlaczego nie da się pisać, więc powodu już nie ma. */
  zamknijBladPisania(): void;
  /** Najpierw zapisuje tekst, który jest właśnie pisany. */
  usun(): void;
}

export interface Sluchacze extends SluchaczeWidoku, SluchaczePisania {
  /**
   * Płótno naciśnięto. Ekran zamyka to, co ma nad nim otwarte, i zwraca true, jeśli coś zamknął: takie naciśnięcie
   * rusza narzędzie dopiero po przeciągnięciu.
   */
  zamknijOtwarte?(): boolean;
  /**
   * Ktoś zmienił tablicę na tym płótnie. Widać to dopiero, gdy zmiany trafią do `Elementy`. `poOdrzuceniu` woła się, gdy
   * serwer ich nie przyjmie.
   */
  wykonaj(dzialanie: Dzialanie, poOdrzuceniu?: () => void): void;
  /** Pobiera plik obrazu o tym skrócie. */
  pobierzObraz: PobierzObraz;
  /** To, co właśnie powstaje na tym płótnie. Pusta lista, gdy nic. */
  poRuchu?(elementy: ElementTablicy[]): void;
  /** Ruch przerwano, więc to, co w nim powstawało, nie trafi na tablicę. */
  poPorzuceniu?(elementy: ElementTablicy[]): void;
  /** Na tym płótnie przybyła część śladu lasera. */
  poSwieceniu?(punkty: Punkt[]): void;
  /** Wskaźnik ruszył się i wskazuje to miejsce tablicy. */
  poWskazaniu?(miejsce: Punkt): void;
  /** Czy coś jest zaznaczone: tylko po zmianie, a w czasie ciągnięcia ramki wybierania wcale. Na początku nie jest. */
  poCzyZaznaczono?(czy: boolean): void;
  /**
   * Jakie groty mają zaznaczone linie i strzałki, a null, gdy zaznaczone jest coś innego albo nic. Przychodzi wtedy, gdy
   * `poCzyZaznaczono`: tylko po zmianie. Na początku null.
   */
  poGrotach?(groty: WspolneGroty): void;
  /**
   * Kolory zaznaczonych kształtów, każde połączenie raz, od najniższego: tylko po zmianie, a w czasie ciągnięcia ramki
   * wybierania wcale. Pusta lista, gdy nie ma zaznaczonego kształtu, i tak jest na początku.
   */
  poKsztaltach?(ksztalty: Czesci[]): void;
}

/** Bez `poczatek` widać początek tablicy w 100%. */
export function utworzPlotno(
  kontener: HTMLElement,
  elementy: Elementy,
  sluchacze: Sluchacze,
  poczatek?: ZostawionyWidok,
): Plotno {
  const ruchWidoku = utworzRuchWidoku(
    kontener,
    sluchacze,
    { nadaz: nadazWarstwami, trwaRuch: () => wskaznik.trwaRuch() },
    poczatek,
  );
  const { widok, przesunWidok } = ruchWidoku;
  let mojRuch: ElementTablicy[] = [];
  let ruchInnych: ElementTablicy[] = [];
  /** Identyfikatory elementów, które narzędzie ukryło do końca ruchu. */
  let ukryte = new Set<string>();
  let narzedzie: Narzedzie | null = null;
  let nazwaNarzedzia: NazwaNarzedzia | null = null;
  let mojKolor = 0;

  const warstwaTla = utworzWarstwe(kontener, widok, narysujKropki);
  const warstwaGotowych = utworzWarstwe(kontener, widok, (ctx, obszar) =>
    narysuj(ctx, nieukryte(obszar), obszar, zasoby),
  );
  /** Widok cofnięty o drogę ruszanych elementów: w nim ich dawne miejsca wypadają tam, gdzie mają być teraz widoczne. */
  const widokRuszanych = { ...widok };
  // Rysowanie setek kresek trwa dłużej niż klatka, a warstwa, której widok się przesuwa, przesuwa gotowy obraz.
  const warstwaRuszanych = utworzWarstwe(kontener, widokRuszanych, (ctx, obszar) => {
    const widoczne = zaznaczenie.ruszane()?.rysowane.filter(({ obrys }) => nachodza(obrys, obszar)) ?? [];
    narysuj(ctx, widoczne.map(({ element }) => element), obszar, zasoby);
  });
  warstwaRuszanych.pokaz(false);
  const warstwaNaZywo = utworzWarstwe(kontener, widok, (ctx, obszar, uklad) => {
    narysuj(ctx, [...ruchInnych, ...mojRuch, ...pisanie.pisany()], obszar, zasoby);
    slady.narysuj(ctx);
    zaznaczenie.narysuj(ctx, obszar, uklad);
  });
  const naTablicy = (piksele: number) => dlugoscNaTablicy(widok, piksele);
  const slady = utworzSlady(warstwaNaZywo.odswiez, naTablicy);
  const zaznaczenie = utworzZaznaczenie(elementy, warstwaNaZywo.odswiez, naTablicy, sluchacze);
  /** Do elementów, które właśnie dostały plik lub czcionkę. Bez obszaru rysuje wszystko. */
  function odswiezElementy(obszar?: Obrys) {
    warstwaGotowych.odswiez(obszar);
    if (zaznaczenie.ruszane()) warstwaRuszanych.odswiez();
  }
  const bitmapy = utworzBitmapy({
    elementy,
    pobierz: sluchacze.pobierzObraz,
    widocznyObszar: ruchWidoku.widocznyObszar,
    skala: () => ukladWidoku(widok, devicePixelRatio).a,
    odswiez: odswiezElementy,
  });
  const czcionka = utworzCzcionke(() => {
    odswiezElementy();
    warstwaNaZywo.odswiez();
  });
  const zasoby: Zasoby = { znajdzBitmape: bitmapy.znajdz, czcionkaGotowa: czcionka.gotowa };
  const pisanie = utworzPisanie({
    kontener,
    widok,
    elementy,
    czcionka,
    przesunWidok,
    odswiezGotowe: warstwaGotowych.odswiez,
    odswiezNaZywo: warstwaNaZywo.odswiez,
    wykonaj: (dzialanie, poOdrzuceniu) => sluchacze.wykonaj(dzialanie, poOdrzuceniu),
  }, sluchacze);
  const warstwy = [warstwaTla, warstwaGotowych, warstwaRuszanych, warstwaNaZywo];
  const kursory = utworzKursory(kontener, widok); // po warstwach, więc leżą nad rysunkiem

  const przestanPilnowac = pilnujRozmiaru(kontener, () => {
    warstwy.forEach((warstwa) => warstwa.dopasuj());
    bitmapy.nadaz();
    ruchWidoku.poZmianieRozmiaru();
  });
  const wskaznik = sluchajWskaznika(kontener, widok, {
    wybraneNarzedzie: () => narzedzie,
    zamknijOtwarte: () => {
      pisanie.zrezygnuj();
      return sluchacze.zamknijOtwarte?.() ?? false;
    },
    reka: lapka({ przesunWidok }),
    przerwij: () => {
      sluchacze.poPorzuceniu?.(mojRuch);
      pokazMojRuch([]);
      ukryj([]);
      przestanRuszac();
      zaznaczenie.przerwijWybieranie();
    },
    zatrzymajPrzejscie: ruchWidoku.zatrzymajPrzejscie,
    poGescie: ruchWidoku.poGescie,
    przesunWidok,
    przyblizDo: ruchWidoku.przyblizDo,
    wskazano: (miejsce) => sluchacze.poWskazaniu?.(miejsce),
  });

  const dzialania = utworzDzialaniaNaZaznaczeniu({
    elementy,
    zaznaczone: zaznaczenie.zaznaczone,
    zaznacz: zaznaczenie.zaznacz,
    widocznyObszar: ruchWidoku.widocznyObszar,
    dlugoscNaTablicy: naTablicy,
    wykonaj: (listy) => sluchacze.wykonaj(listy),
  });

  function nadazWarstwami() {
    warstwaTla.nadaz();
    warstwaGotowych.nadaz();
    // Pustej warstwy nie ruszamy, bo kopiowanie pustego obrazu kosztuje tyle samo. Nadąży przy następnym rysowaniu.
    const bezElementow = [mojRuch, ruchInnych, pisanie.pisany()].every((lista) => lista.length === 0);
    const pusta = bezElementow && !slady.swieca() && zaznaczenie.puste();
    if (!pusta) warstwaNaZywo.nadaz();
    kursory.nadaz();
    bitmapy.nadaz();
    pisanie.nadaz();
  }

  function pokazMojRuch(ruch: ElementTablicy[], zmieniony?: Obrys) {
    mojRuch = ruch;
    warstwaNaZywo.odswiez(zmieniony);
    sluchacze.poRuchu?.(ruch);
  }

  function nieukryte(obszar: Obrys): ElementTablicy[] {
    return elementy.wObszarze(obszar).filter(({ id }) => !ukryte.has(id) && !pisanie.poprawia(id));
  }

  /** Zaznaczony tekst osoba może zaraz otworzyć do poprawy. */
  function zaznacz(identyfikatory: string[]) {
    zaznaczenie.zaznacz(identyfikatory);
    if (zaznaczenie.zaznaczone().some(jestTekstem)) pisanie.przygotuj();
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

  /** `rusz` przenosi zaznaczone elementy albo zmienia im rozmiar. */
  function pokazRuszane(rusz: () => void) {
    const przedtem = zaznaczenie.ruszane();
    rusz();
    const { rysowane, droga } = zaznaczenie.ruszane()!;
    Object.assign(widokRuszanych, { ...widok, x: widok.x - droga.dx, y: widok.y - droga.dy });
    if (rysowane === przedtem?.rysowane) {
      warstwaRuszanych.nadaz();
      return;
    }
    if (!przedtem) {
      ukryj(rysowane.map(({ element }) => element.id));
      warstwaRuszanych.pokaz(true);
    }
    warstwaRuszanych.odswiez();
  }

  function przestanRuszac() {
    if (!zaznaczenie.ruszane()) return;
    zaznaczenie.przestanRuszac();
    ukryj([]);
    warstwaRuszanych.pokaz(false);
  }

  elementy.poZmianie = ({ nowe, zmienione }: DoNarysowania) => {
    if (nowe.size > 0) {
      warstwaGotowych.dorysuj((ctx, obszar) =>
        narysuj(ctx, nieukryte(obszar).filter((element) => nowe.has(element)), obszar, zasoby),
      );
    }
    zmienione.forEach((obszar) => warstwaGotowych.odswiez(obszar));
    zaznaczenie.nadaz().forEach((miejsce) => warstwaRuszanych.odswiez(miejsce));
    bitmapy.nadaz();
    pisanie.nadazZaZmianami();
  };

  return {
    wybierz(nazwa, styl) {
      pisanie.zrezygnuj();
      pisanie.zakoncz();
      if (nazwa === "tekst") pisanie.przygotuj();
      if (nazwa !== "zaznaczanie") {
        if (!zaznaczenie.puste()) wskaznik.przerwijZmienianie();
        zaznaczenie.zaznacz([]);
      }
      nazwaNarzedzia = nazwa;
      narzedzie = narzedzia[nazwa]({
        styl,
        dlugoscNaTablicy: naTablicy,
        trafione: (punkt, promien) => elementy.trafione(punkt, promien),
        pokazNaZywo: pokazMojRuch,
        ukryj,
        zaznacz,
        przelacz: zaznaczenie.przelacz,
        zaznaczony: zaznaczenie.zaznaczony,
        wRamce: zaznaczenie.obejmuje,
        wybieraj: zaznaczenie.wybieraj,
        uchwytPod: zaznaczenie.uchwytPod,
        przenies: (droga) => pokazRuszane(() => zaznaczenie.przenies(droga)),
        zmienRozmiar: (zmiana) => pokazRuszane(() => zaznaczenie.zmienRozmiar(zmiana)),
        ruszane: zaznaczenie.ruszane,
        przestanRuszac,
        swiec(punkty) {
          slady.dodaj(MOJA_KARTA, punkty, kolorOsoby(mojKolor));
          sluchacze.poSwieceniu?.(punkty);
        },
        pisz(miejsce, poprawiany) {
          zaznaczenie.zaznacz([]);
          pisanie.pisz(miejsce, poprawiany);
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
    przyblizKrokiem: ruchWidoku.przyblizKrokiem,
    pokazObszar: ruchWidoku.pokazObszar,
    prowadz: ruchWidoku.prowadz,
    wroc: ruchWidoku.wroc,
    trwaZmienianie: wskaznik.trwaZmienianie,
    przerwijZmienianie: wskaznik.przerwijZmienianie,
    odznacz() {
      if (zaznaczenie.puste()) return;
      if (wskaznik.trwaZmienianie()) wskaznik.przerwijZmienianie();
      else zaznaczenie.zaznacz([]);
    },
    naZaznaczeniu: (dzialanie) => !wskaznik.trwaRuch() && dzialania[dzialanie](),
    zmienGroty(groty) {
      if (wskaznik.trwaRuch()) return;
      const zmiany = zmianyGrotow(zaznaczenie.zaznaczone(), groty);
      if (zmiany.length > 0) sluchacze.wykonaj([zmiany]);
    },
    zmienKsztalty(zmiana) {
      if (wskaznik.trwaRuch()) return;
      const zmiany = zmianyKsztaltow(zaznaczenie.zaznaczone(), zmiana);
      if (zmiany.length > 0) sluchacze.wykonaj([zmiany]);
    },
    kopiuj: () => !wskaznik.trwaRuch() && dzialania.kopiuj(),
    wstawObraz(obraz, ktory) {
      const element = obrazNaSrodku(obraz, ruchWidoku.widocznyObszar(), Math.round(naTablicy(ktory * ODSTEP_KOPII)));
      bitmapy.podaj(element, obraz.plik);
      sluchacze.wykonaj([[{ operacja: "dodaj", element }]]);
      if (nazwaNarzedzia === "zaznaczanie" && !wskaznik.trwaRuch()) zaznaczenie.zaznacz([element.id]);
    },
    ponowObrazy: bitmapy.ponow,
    zamknijBladPisania: pisanie.zamknijBlad,
    usun() {
      pisanie.zrezygnuj();
      pisanie.zakoncz();
      elementy.poZmianie = undefined;
      ruchWidoku.usun();
      slady.usun();
      wskaznik.usun();
      przestanPilnowac();
      warstwy.forEach((warstwa) => warstwa.usun());
      kursory.usun();
      bitmapy.usun();
      czcionka.usun();
    },
  };
}

function narysuj(
  ctx: CanvasRenderingContext2D,
  elementy: ElementTablicy[],
  obszar: Obrys,
  zasoby: Zasoby,
) {
  for (const element of elementy) rodzajElementu(element).narysuj(ctx, element, obszar, zasoby);
}
