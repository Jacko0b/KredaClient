/**
 * Rozmowa na żywo o jednej tablicy: łączy `Elementy` z serwerem. Wysyła moje zmiany i ruch, przyjmuje cudze, prosi o kawałki,
 * na które patrzę, i mówi ekranowi, w jakim stanie jest połączenie.
 */
import type { Elementy, Lista } from "../tablica/elementy";
import type { Obrys, Punkt } from "../tablica/geometria";
import { kawalkiZZapasem } from "../tablica/kawalki";
import type { ElementTablicy } from "../tablica/rodzaje";
import { punktyKreski, type Kreska } from "../tablica/rodzaje/kreska";
import type { Ogladany } from "../tablica/widok";
import { Kawalki } from "./kawalki";
import { Kolejka } from "./kolejka";
import { CudzeKursory, wysylanieKursora, type EkranKursorow } from "./kursory";
import { wysylanieSladu } from "./laser";
import { utworzLacze, type EtapLacza, type PowodOdmowy } from "./lacze";
import { dodajNadawce, usunNadawce, zglosUtrate } from "./niewyslane";
import { najwyzejCo } from "./odstep";
import type { DoSerwera, Obecny, OdSerwera } from "./protokol";
import { RuchInnych, wysylanieKreski } from "./ruch";
import { poZalogowaniu } from "./sesja";
import { WidokiInnych, wysylanieWidoku } from "./widoki";

const ODSTEP_KAWALKOW = 100; // przy szybkim przesuwaniu widoczne kawałki zmieniają się co klatkę
const OPOZNIENIE_WCZYTYWANIA = 400; // przy szybkim łączu dopisek o wczytywaniu nie miga

/** Osoba obecna na tablicy, choćby w kilku kartach. */
export interface Osoba extends Pick<Obecny, "konto" | "nick" | "kolor"> {
  /** Czy wiadomo, na co patrzy. Sam obszar zmienia się zbyt często, żeby odświeżał ekran: podaje go `widokOsoby`. */
  znanyWidok: boolean;
}

export interface StanRozmowy {
  etap: EtapLacza;
  /** Obecni bez powtórzeń, ja pierwszy. Bez połączenia nie wiadomo, kto jest, więc lista jest pusta. */
  osoby: Osoba[];
  /** Numer mojego koloru. Po zerwaniu połączenia zostaje ostatni znany, a przed pierwszym go nie ma. */
  mojKolor?: number;
  /** Konto osoby, za której widokiem idzie mój. Zawsze ktoś z `osoby` o znanym widoku. */
  podazaZa: number | null;
  /** Dlaczego moja ostatnia zmiana się nie zapisała: miała za dużo elementów albo z innego powodu. Null, gdy się zapisała. */
  odrzucono: null | "blad" | "zaDuza";
  /** Na widoczny fragment tablicy czekamy już tak długo, że trzeba o tym powiedzieć. */
  wczytuje: boolean;
}

export const STAN_POCZATKOWY: StanRozmowy = { etap: "laczenie", osoby: [], podazaZa: null, odrzucono: null, wczytuje: false };

export interface KoniecRozmowy {
  /** O braku sesji mówi ekran logowania, który zastępuje tablicę. */
  powod: Exclude<PowodOdmowy, "sesja">;
  /** Czy były zmiany, których serwer nie zapisał. */
  przepadly: boolean;
}

export interface SluchaczeRozmowy {
  poStanie(stan: StanRozmowy): void;
  /** Tak teraz nazywa się tablica. */
  poNazwie(nazwa: string): void;
  /** Rozmowa skończyła się na stałe, choć ekran jest otwarty. */
  poKoncu(koniec: KoniecRozmowy): void;
  poRuchuInnych(elementy: ElementTablicy[], zmieniony: Obrys): void;
  /** Cudze ślady lasera: dopisuje część i gasi te, których kart już nie ma. */
  slady: {
    pokaz(karta: number, punkty: Punkt[], kolor: number): void;
    zostawTylko(karty: number[]): void;
  };
  /** Mój widok ma iść do tego obszaru, bo za kimś podążam. Null: ma zostać w miejscu. Ten sam obszar może przyjść wiele razy. */
  poCeluPodazania(obszar: Obrys | null): void;
  /** Pokazuje i chowa cudze kursory. */
  kursory: EkranKursorow;
  /** Moja lista się nie zapisze, a jej zmiany zniknęły już z `Elementy`. */
  poOdrzuceniu(idListy: string): void;
}

export interface Rozmowa {
  /** Pokazuje moje zmiany od razu i wysyła je w tle. */
  wykonaj(lista: Lista): void;
  /** Co właśnie rysuję. Pusta lista, gdy nic. Inni widzą na żywo tylko kreski. */
  pokazRuch(elementy: ElementTablicy[]): void;
  /** Zrezygnowałem z tego, co rysowałem, więc inni mają to usunąć. */
  porzucRuch(elementy: ElementTablicy[]): void;
  /** Przybyła część mojego śladu lasera. */
  swiec(punkty: Punkt[]): void;
    patrzNa(widziany: Ogladany): void;
  /** Osoba włącza podążanie, przełącza je na kogoś innego albo kończy (null), także tym, że sama rusza widok. */
  podazajZa(konto: number | null): void;
  /** Mój wskaźnik ruszył się i wskazuje to miejsce tablicy. */
  wskaz(miejsce: Punkt): void;
  /** Na co patrzy osoba w karcie, w której ostatnio coś zrobiła. */
  widokOsoby(konto: number): Obrys | undefined;
  polaczPonownie(): void;
  /** Ekran już nie słucha. Rozmowa kończy się sama, gdy serwer odpowie na wszystkie moje zmiany albo nie da się ich wysłać. */
  zakoncz(): void;
}

/** Rozmowa należy do osoby o podanym nicku i tylko jako ona wysyła zmiany. */
export function utworzRozmowe(tablica: string, nick: string, elementy: Elementy, ekran: SluchaczeRozmowy): Rozmowa {
  let sluchacze: SluchaczeRozmowy | null = ekran;
  let stan = STAN_POCZATKOWY;
  /** Listy zapisane przed zerwaniem połączenia. O tym, co z nich zostało, dowiemy się dopiero z kawałków. */
  let bezKolejnosci: Lista[] = [];
  let odliczanie: ReturnType<typeof setTimeout> | undefined;

  const kawalki = new Kawalki(elementy);
  const ruchInnych = new RuchInnych((kreski, zmieniony) => sluchacze?.poRuchuInnych(kreski, zmieniony));
  const cudzeKursory = new CudzeKursory(nick, {
    pokaz: (kursor) => sluchacze?.kursory.pokaz(kursor),
    schowaj: (karta) => sluchacze?.kursory.schowaj(karta),
  });
  const widokiInnych = new WidokiInnych();
  /** Numer koloru każdej karty, bo wiadomość `laser` go nie niesie. */
  let koloryKart = new Map<number, number>();
  let lacze = polacz();
  const kolejka = new Kolejka({
    jestPolaczenie,
    wyslij: (tekst) => lacze.wyslij(tekst),
    zaDuza: ({ id }) => odrzuc(id, "zaDuza"),
  });
  const nadawca = { nick, maNiewyslane: () => !kolejka.pusta() };
  const wyslij = (wiadomosc: DoSerwera) => lacze.wyslij(JSON.stringify(wiadomosc));
  const wyslijRuch = wysylanieKreski((czesc) => wyslij({ typ: "punkty", ...czesc }));
  const wyslijSlad = wysylanieSladu((czesc) => wyslij({ typ: "laser", ...czesc }));
  const mojWidok = wysylanieWidoku((widok) => wyslij({ typ: "widok", ...widok, za: stan.podazaZa ?? undefined }));
  const wyslijKursor = wysylanieKursora((miejsce) => wyslij({ typ: "kursor", ...miejsce }));
  const popros = najwyzejCo(ODSTEP_KAWALKOW, () => {
    if (jestPolaczenie()) wyslij(kawalki.popros());
  });

  function polacz() {
    return utworzLacze(tablica, nick, { poEtapie, poWiadomosci, poOdmowie });
  }

  function jestPolaczenie() {
    return stan.etap === "polaczono";
  }

  function zmienStan(zmiana: Partial<StanRozmowy>) {
    const nowy = { ...stan, ...zmiana };
    if (JSON.stringify(nowy) === JSON.stringify(stan)) return;
    stan = nowy;
    sluchacze?.poStanie(stan);
  }

  function poEtapie(etap: EtapLacza) {
    if (etap === "polaczono") {
      zmienStan({ etap });
      if (kawalki.jestOCoProsic()) wyslij(kawalki.popros()); // serwer może odpowiedzieć, zanim płótno pozna swój rozmiar
      mojWidok.wyslijObecny();
      kolejka.wyslijOdNowa();
    } else {
      widokiInnych.zastap([]);
      zmienStan({ etap, osoby: [] });
      nadazajZaOsoba();
      zostawRuch([]);
      zamknijGdySkonczone();
    }
    sprawdzWczytywanie();
  }

  /** `wczytuje` włącza się z opóźnieniem, a wyłącza od razu. Kolejne wywołania nie zaczynają odliczania od nowa. */
  function sprawdzWczytywanie() {
    if (jestPolaczenie() && kawalki.brakujeWidocznych()) {
      odliczanie ??= setTimeout(() => zmienStan({ wczytuje: true }), OPOZNIENIE_WCZYTYWANIA);
    } else {
      clearTimeout(odliczanie);
      odliczanie = undefined;
      zmienStan({ wczytuje: false });
    }
  }

  function poOdmowie(powod: PowodOdmowy) {
    const niewyslane = nadawca.maNiewyslane();
    if (powod === "sesja" && niewyslane) {
      poZalogowaniu(() => (lacze = polacz())); // nowe łącze znów sprawdza, kto jest zalogowany
      return;
    }
    if (powod !== "sesja") {
      if (sluchacze) sluchacze.poKoncu({ powod, przepadly: niewyslane });
      else if (niewyslane) zglosUtrate({ nick, powod });
    }
    posprzataj();
  }

  /** Usuwa z ekranu cały ruch na żywo kart, których nie ma wśród obecnych. */
  function zostawRuch(obecni: Obecny[]) {
    const karty = obecni.map(({ karta }) => karta);
    ruchInnych.zostawTylko(karty);
    sluchacze?.slady.zostawTylko(karty);
    cudzeKursory.zostawTylko(obecni);
  }

  function poWiadomosci(wiadomosc: OdSerwera) {
    switch (wiadomosc.typ) {
      case "osoby":
        widokiInnych.zastap(wiadomosc.osoby);
        koloryKart = new Map(wiadomosc.osoby.map(({ karta, kolor }) => [karta, kolor]));
        zmienStan({
          osoby: zeZnanymiWidokami(osobyZKart(nick, wiadomosc.osoby)),
          mojKolor: koloryKart.get(wiadomosc.ty),
        });
        nadazajZaOsoba();
        zostawRuch(wiadomosc.osoby);
        break;
      case "nazwa":
        sluchacze?.poNazwie(wiadomosc.nazwa);
        break;
      case "kawalek":
        kawalki.przyjmij(wiadomosc);
        ruchInnych.usun(wiadomosc.elementy.map(({ id }) => id));
        zdejmijBezKolejnosci();
        sprawdzWczytywanie();
        break;
      case "zmiana":
        elementy.przyjmij(wiadomosc.zmiany);
        kawalki.podniesWersje(wiadomosc.wersja);
        ruchInnych.usun(wiadomosc.zmiany.flatMap((zmiana) => (zmiana.operacja === "usun" ? [] : [zmiana.element.id])));
        break;
      case "potwierdzenie":
        potwierdz(wiadomosc);
        kawalki.podniesWersje(wiadomosc.wersja);
        break;
      case "blad":
        if (wiadomosc.id) odrzuc(wiadomosc.id, wiadomosc.zaDuza ? "zaDuza" : "blad");
        break;
      case "laser": {
        const kolor = koloryKart.get(wiadomosc.karta);
        if (kolor !== undefined) sluchacze?.slady.pokaz(wiadomosc.karta, punktyKreski(wiadomosc), kolor);
        break;
      }
      case "kursor":
        cudzeKursory.przesun(wiadomosc.karta, wiadomosc);
        break;
      case "punkty":
        ruchInnych.dopisz(wiadomosc.karta, wiadomosc);
        break;
      case "porzuc":
        ruchInnych.porzuc(wiadomosc.karta, wiadomosc.id);
        break;
      case "widok":
        widokiInnych.zmien(wiadomosc.karta, wiadomosc);
        zmienStan({ osoby: zeZnanymiWidokami(stan.osoby) });
        nadazajZaOsoba();
        break;
    }
  }

  function zeZnanymiWidokami(osoby: Omit<Osoba, "znanyWidok">[]): Osoba[] {
    return osoby.map((osoba) => ({ ...osoba, znanyWidok: widokiInnych.obszarOsoby(osoba.konto) !== undefined }));
  }

  /** Po każdej zmianie cudzych widoków podaje ekranowi, dokąd iść, albo kończy podążanie, gdy nie ma już za kim. */
  function nadazajZaOsoba() {
    const { podazaZa, osoby } = stan;
    if (podazaZa === null) return;
    if (osoby.some(({ konto, znanyWidok }) => konto === podazaZa && znanyWidok)) {
      const [ja] = osoby;
      sluchacze?.poCeluPodazania(widokiInnych.obszarZrodla(podazaZa, ja.konto) ?? null);
    } else {
      zmienPodazanie(null);
      mojWidok.wyslijObecny(); // nie jest to działanie osoby
    }
  }

  /** Najpierw zatrzymuje widok, póki wiadomo, że to jeszcze podążanie go zmieniło, a nie osoba. */
  function zmienPodazanie(podazaZa: number | null) {
    sluchacze?.poCeluPodazania(null);
    zmienStan({ podazaZa });
  }

  function potwierdz({ id, kolejnosc, wersja }: Extract<OdSerwera, { typ: "potwierdzenie" }>) {
    const lista = kolejka.zdejmij(id);
    if (!lista) return;
    zmienStan({ odrzucono: null });
    if (kolejnosc) {
      elementy.zatwierdz(lista, kolejnosc, wersja);
    } else {
      bezKolejnosci.push(lista);
      zdejmijBezKolejnosci();
    }
    zamknijGdySkonczone();
  }

  /**
   * Powtórzoną listę serwer potwierdza bez kolejności, bo zapisał ją przed zerwaniem połączenia, a od tego czasu ktoś mógł ją
   * zmienić. Prawdę o jej elementach mają kawałki, więc do ich przyjścia zostaje na ekranie to, co było.
   */
  function zdejmijBezKolejnosci() {
    if (bezKolejnosci.length === 0 || !kawalki.wczytane()) return;
    bezKolejnosci.forEach((lista) => elementy.zatwierdzBezKolejnosci(lista));
    bezKolejnosci = [];
  }

  function odrzuc(id: string, powod: "blad" | "zaDuza") {
    const lista = kolejka.zdejmij(id);
    if (!lista) return;
    elementy.wycofaj(lista);
    zmienStan({ odrzucono: powod });
    if (sluchacze) sluchacze.poOdrzuceniu(id);
    else zglosUtrate({ nick, powod: "serwer" });
    zamknijGdySkonczone();
  }

  /** Po „rozłączono” połączyć może tylko osoba, a ona już wyszła. */
  function zamknijGdySkonczone() {
    if (sluchacze) return;
    if (kolejka.pusta()) {
      posprzataj();
    } else if (stan.etap === "rozlaczono") {
      zglosUtrate({ nick, powod: "serwer" });
      posprzataj();
    }
  }

  function posprzataj() {
    window.removeEventListener("beforeunload", zapytajPrzedZamknieciem);
    usunNadawce(nadawca);
    clearTimeout(odliczanie);
    zostawRuch([]);
    lacze.zamknij();
  }

  function zapytajPrzedZamknieciem(zdarzenie: BeforeUnloadEvent) {
    if (nadawca.maNiewyslane()) zdarzenie.preventDefault();
  }
  window.addEventListener("beforeunload", zapytajPrzedZamknieciem);
  dodajNadawce(nadawca);

  return {
    wykonaj(lista) {
      const odwrotne = elementy.odwroc(lista); // przed wykonaniem, bo zależy od obecnego stanu
      elementy.wykonaj(lista);
      kolejka.dodaj(lista, odwrotne);
      mojWidok.poDzialaniu();
    },
    pokazRuch(elementy) {
      wyslijRuch(elementy.find(jestKreska));
    },
    porzucRuch(elementy) {
      elementy.filter(jestKreska).forEach(({ id }) => wyslij({ typ: "porzuc", id }));
    },
    swiec: wyslijSlad,
    patrzNa(widziany) {
      if (stan.podazaZa === null) mojWidok.poDzialaniu(widziany);
      else mojWidok.poProwadzeniu(widziany);
      if (!kawalki.ogladaj(kawalkiZZapasem(widziany))) return;
      popros();
      sprawdzWczytywanie();
    },
    podazajZa(konto) {
      if (konto === stan.podazaZa) return;
      zmienPodazanie(konto);
      mojWidok.poDzialaniu();
      nadazajZaOsoba();
    },
    wskaz: wyslijKursor,
    widokOsoby: (konto) => widokiInnych.obszarOsoby(konto),
    polaczPonownie: () => lacze.polaczPonownie(),
    zakoncz() {
      sluchacze = null;
      zamknijGdySkonczone();
    },
  };
}

function jestKreska(element: ElementTablicy): element is Kreska {
  return element.rodzaj === "kreska";
}

/** Łączy karty jednej osoby. Ja pierwszy, pozostali w kolejności wejścia. */
function osobyZKart(moj: string, karty: Obecny[]): Omit<Osoba, "znanyWidok">[] {
  const osoby = new Map(karty.map(({ konto, nick, kolor }) => [konto, { konto, nick, kolor }]));
  return [...osoby.values()].sort((a, b) => Number(b.nick === moj) - Number(a.nick === moj));
}
