/**
 * Życie otwartej tablicy: tworzy i sprząta elementy, rozmowę z serwerem, historię i płótno, łączy je ze sobą i podpina
 * skróty. Ekran dostaje to, co ma pokazać, i funkcje dla przycisków.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { pobierzObraz } from "../polaczenie/obrazy";
import { STAN_POCZATKOWY, utworzRozmowe, type KoniecRozmowy, type Rozmowa } from "../polaczenie/rozmowa";
import type { ZmianaCzesci } from "../tablica/czesciKsztaltow";
import type { DzialanieNaZaznaczeniu } from "../tablica/dzialaniaNaZaznaczeniu";
import type { Panele } from "../tablica/edytor/wolneMiejsce";
import { Elementy } from "../tablica/elementy";
import type { Obrys } from "../tablica/geometria";
import type { WspolneGroty } from "../tablica/groty";
import { Historia } from "../tablica/historia";
import type { PlikObrazu } from "../tablica/miejsceObrazu";
import type { NazwaNarzedzia } from "../tablica/narzedzia";
import type { BladPisania } from "../tablica/pisanie";
import { utworzPlotno, type Plotno } from "../tablica/plotno";
import type { Czesci, StylKsztaltu } from "../tablica/rodzaje/ksztalt";
import type { Groty } from "../tablica/rodzaje/strzalka";
import { sluchajSchowka } from "../tablica/schowek";
import { sluchajSkrotow } from "../tablica/skroty";
import type { ZostawionyWidok } from "../tablica/widok";
import { useDodawanieObrazow } from "./useDodawanieObrazow";

export interface OpcjeTablicy {
  id: string;
  nick: string;
  /** Od niego zaczyna płótno. Musi być stały między odświeżeniami. */
  ostatniWidok?: ZostawionyWidok;
  /** Musi być stała między odświeżeniami. */
  poKoncu: (koniec: KoniecRozmowy) => void;
  /** Musi być stała między odświeżeniami. */
  poNazwie: (nazwa: string) => void;
  /**
   * Skrót albo przycisk zaznaczył elementy lub dodaje obraz, więc ekran ma przejść na zaznaczanie. Musi być stała między
   * odświeżeniami.
   */
  poZaznaczeniu: () => void;
  narzedzie: NazwaNarzedzia;
  styl: StylKsztaltu;
  /** Zamyka to, co ekran ma otwarte nad płótnem, i mówi, czy coś zamknął. */
  zamknijOtwarte: () => boolean;
  /** Oddaje fokus wybranemu narzędziu. Musi być stała między odświeżeniami. */
  oddajFokus: () => void;
}

export function useTablica(opcje: OpcjeTablicy) {
  const { id, nick, ostatniWidok, poKoncu, poNazwie, poZaznaczeniu, narzedzie, styl, zamknijOtwarte, oddajFokus } = opcje;
  const ekranRef = useRef<HTMLDivElement>(null);
  const kontenerRef = useRef<HTMLDivElement>(null);
  const plotnoRef = useRef<Plotno | null>(null);
  const rozmowaRef = useRef<Rozmowa | null>(null);
  const historiaRef = useRef<Historia | null>(null);
  // Zmienia się z każdym stanem ekranu, a płótno powstaje raz.
  const zamknijRef = useRef(zamknijOtwarte);
  const [procent, setProcent] = useState(100);
  const [stan, setStan] = useState(STAN_POCZATKOWY);
  const [moznaCofnac, setMoznaCofnac] = useState(false);
  const [moznaPonowic, setMoznaPonowic] = useState(false);
  const [moznaWrocic, setMoznaWrocic] = useState(false);
  const [zaznaczono, setZaznaczono] = useState(false);
  const [groty, setGroty] = useState<WspolneGroty>(null);
  const [ksztalty, setKsztalty] = useState<Czesci[]>([]);
  const [pisze, setPisze] = useState(false);
  const [bladPisania, setBladPisania] = useState<BladPisania | null>(null);

  useEffect(() => {
    zamknijRef.current = zamknijOtwarte;
  }, [zamknijOtwarte]);

  // `useLayoutEffect`, bo sprząta, gdy płótno jest jeszcze na stronie. Później miałoby rozmiar 0 i zdążyłoby ogłosić
  // serwerowi zły środek widoku, do którego osoba potem wraca.
  useLayoutEffect(() => {
    const elementy = new Elementy();
    const rozmowa = utworzRozmowe(id, nick, elementy, {
      poStanie: (nowy) => {
        setStan(nowy);
        plotno.ustawMojKolor(nowy.mojKolor ?? 0);
      },
      poKoncu,
      poNazwie,
      poRuchuInnych: (kreski, zmieniony) => plotno.pokazRuchInnych(kreski, zmieniony),
      poCeluPodazania: (obszar) => plotno.prowadz(obszar),
      poOdrzuceniu: (idListy) => historia.odrzucono(idListy),
      slady: {
        pokaz: (karta, punkty, kolor) => plotno.pokazCudzySlad(karta, punkty, kolor),
        zostawTylko: (karty) => plotno.zostawSlady(karty),
      },
      kursory: {
        pokaz: (kursor) => plotno.pokazCudzyKursor(kursor),
        schowaj: (karta) => plotno.schowajCudzyKursor(karta),
      },
    });
    const historia = new Historia(elementy, {
      wykonaj: rozmowa.wykonaj,
      poZmianie: (cofnac, ponowic) => {
        setMoznaCofnac(cofnac);
        setMoznaPonowic(ponowic);
      },
    });
    const plotno = utworzPlotno(kontenerRef.current!, elementy, {
      zamknijOtwarte: () => zamknijRef.current(),
      wykonaj: (dzialanie, poOdrzuceniu) => historia.wykonaj(dzialanie, poOdrzuceniu),
      pobierzObraz: (skrot, sygnal) => pobierzObraz(id, skrot, sygnal),
      poRuchu: rozmowa.pokazRuch,
      poPorzuceniu: rozmowa.porzucRuch,
      poSwieceniu: rozmowa.swiec,
      poWidoku: rozmowa.patrzNa,
      poRuszeniuWidoku: () => rozmowa.podazajZa(null),
      poWskazaniu: rozmowa.wskaz,
      poProcencie: setProcent,
      poCzyZaznaczono: setZaznaczono,
      poGrotach: setGroty,
      poKsztaltach: setKsztalty,
      poMoznaWrocic: setMoznaWrocic,
      poPisaniu(trwa) {
        setPisze(trwa);
        if (trwa) rozmowa.podazajZa(null); // cudzy widok zabierałby pole spod palców
      },
      poEscape: oddajFokus,
      poBledziePisania: setBladPisania,
      panele: () => miejscaPaneli(ekranRef.current!),
    }, ostatniWidok);
    plotnoRef.current = plotno;
    rozmowaRef.current = rozmowa;
    historiaRef.current = historia;
    return () => {
      plotno.usun();
      rozmowa.zakoncz();
    };
  }, [id, nick, ostatniWidok, poKoncu, poNazwie, oddajFokus]);

  useEffect(() => {
    plotnoRef.current?.wybierz(narzedzie, styl);
  }, [narzedzie, styl]);

  useEffect(() => {
    if (stan.etap === "polaczono") plotnoRef.current!.ponowObrazy();
  }, [stan.etap]);

  const wstawObraz = useCallback((obraz: PlikObrazu, ktory: number) => plotnoRef.current!.wstawObraz(obraz, ktory), []);
  const obrazy = useDodawanieObrazow({ tablica: id, wstaw: wstawObraz, poWyborze: poZaznaczeniu });
  const { dodajObrazy } = obrazy;

  /** W trakcie rysowania cofa tylko to, co właśnie powstaje. */
  const cofnij = useCallback(() => {
    if (plotnoRef.current!.trwaZmienianie()) plotnoRef.current!.przerwijZmienianie();
    else historiaRef.current!.cofnij();
  }, []);
  const ponow = useCallback(() => {
    if (!plotnoRef.current!.trwaZmienianie()) historiaRef.current!.ponow();
  }, []);

  /** Wspólne dla skrótów i przycisków. */
  const naZaznaczeniu = useCallback((dzialanie: DzialanieNaZaznaczeniu) => {
    if (plotnoRef.current!.naZaznaczeniu(dzialanie)) poZaznaczeniu();
  }, [poZaznaczeniu]);

  const zmienGroty = (nowe: Groty) => plotnoRef.current!.zmienGroty(nowe);
  const zmienKsztalty = (zmiana: ZmianaCzesci) => plotnoRef.current!.zmienKsztalty(zmiana);

  useEffect(() => {
    const sluchanie = new AbortController();
    sluchajSkrotow({
      cofnij,
      ponow,
      odznacz: () => plotnoRef.current!.odznacz(),
      usunZaznaczone: () => naZaznaczeniu("usunZaznaczone"),
      powiel: () => naZaznaczeniu("powiel"),
      naWierzch: () => naZaznaczeniu("naWierzch"),
      podSpod: () => naZaznaczeniu("podSpod"),
      zaznaczWidoczne: () => naZaznaczeniu("zaznaczWidoczne"),
    }, sluchanie.signal);
    sluchajSchowka({
      kopiuj: () => plotnoRef.current!.kopiuj(),
      wklejElementy: () => naZaznaczeniu("wklej"),
      wklejObrazy: dodajObrazy,
    }, sluchanie.signal);
    return () => sluchanie.abort();
  }, [cofnij, ponow, naZaznaczeniu, dodajObrazy]);

  // Kółko z Ctrl lub Cmd nad panelami powiększałoby całą stronę. `onWheel` z Reacta nie może tego zatrzymać.
  useEffect(() => {
    const zatrzymajPowiekszanie = (zdarzenie: WheelEvent) => {
      if (zdarzenie.ctrlKey || zdarzenie.metaKey) zdarzenie.preventDefault();
    };
    const ekran = ekranRef.current!;
    ekran.addEventListener("wheel", zatrzymajPowiekszanie, { passive: false });
    return () => ekran.removeEventListener("wheel", zatrzymajPowiekszanie);
  }, []);

  const przejdzDoOsoby = (konto: number) => {
    const obszar = rozmowaRef.current?.widokOsoby(konto);
    return obszar ? plotnoRef.current!.pokazObszar(obszar) : false;
  };

  return {
    ekranRef,
    kontenerRef,
    stan,
    procent,
    /** W trakcie pisania cofanie należy do pola. */
    moznaCofnac: moznaCofnac && !pisze,
    moznaPonowic: moznaPonowic && !pisze,
    moznaWrocic,
    bladPisania,
    zamknijBladPisania: () => plotnoRef.current!.zamknijBladPisania(),
    /** Tylko gdy coś jest zaznaczone. */
    zaznaczenie: zaznaczono ? { naZaznaczeniu, groty, zmienGroty, ksztalty, zmienKsztalty } : undefined,
    cofnij,
    ponow,
    obrazy,
    przybliz: (kierunek: 1 | -1) => plotnoRef.current?.przyblizKrokiem(kierunek),
    przejdzDoOsoby,
    podazajZa: (konto: number | null) => rozmowaRef.current?.podazajZa(konto),
    wroc: () => plotnoRef.current!.wroc(),
    polaczPonownie: () => rozmowaRef.current?.polaczPonownie(),
  };
}

/** Miejsca paneli, pod którymi nie widać pisanego tekstu. */
function miejscaPaneli(ekran: HTMLElement): Panele {
  return {
    pasekNarzedzi: miejsce(ekran, ".pasek-narzedzi"),
    listaOsob: miejsce(ekran, ".lista-osob"),
    przyblizanie: miejsce(ekran, ".przyblizanie"),
  };
}

function miejsce(ekran: HTMLElement, panel: string): Obrys {
  const { left, top, right, bottom } = ekran.querySelector(panel)!.getBoundingClientRect();
  return { x0: left, y0: top, x1: right, y1: bottom };
}
