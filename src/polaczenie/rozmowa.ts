/**
 * Rozmowa na żywo o jednej tablicy: łączy `Elementy` z serwerem. Wysyła moje zmiany i ruch, przyjmuje cudze, prosi o kawałki,
 * na które patrzę, i mówi ekranowi, w jakim stanie jest połączenie.
 */
import type { Elementy, Lista, Zmiana } from "../tablica/elementy";
import type { Obrys } from "../tablica/geometria";
import { kawalkiZZapasem } from "../tablica/kawalki";
import type { ElementTablicy } from "../tablica/rodzaje";
import { Kawalki } from "./kawalki";
import { Kolejka } from "./kolejka";
import { utworzLacze, type EtapLacza, type PowodOdmowy } from "./lacze";
import { najwyzejCo } from "./odstep";
import type { DoSerwera, Obecny, OdSerwera } from "./protokol";
import { RuchInnych, wysylanieKreski } from "./ruch";

const ODSTEP_KAWALKOW = 100; // przy szybkim przesuwaniu widoczne kawałki zmieniają się co klatkę

export interface StanRozmowy {
  etap: EtapLacza;
  /** Nicki obecnych bez powtórzeń, ja pierwszy. Bez połączenia nie wiadomo, kto jest, więc lista jest pusta. */
  osoby: string[];
  /** Serwer nie przyjął mojej ostatniej zmiany, a nie było to samo usuwanie. */
  odrzucono: boolean;
}

export const STAN_POCZATKOWY: StanRozmowy = { etap: "laczenie", osoby: [], odrzucono: false };

export interface KoniecRozmowy {
  /** O braku sesji mówi ekran logowania, który zastępuje tablicę. */
  powod: Exclude<PowodOdmowy, "sesja">;
  /** Czy były zmiany, których serwer nie zapisał. */
  przepadly: boolean;
}

export interface SluchaczeRozmowy {
  poStanie(stan: StanRozmowy): void;
  /** Rozmowa skończyła się na stałe, choć ekran jest otwarty. */
  poKoncu(koniec: KoniecRozmowy): void;
  poRuchuInnych(elementy: ElementTablicy[], zmieniony: Obrys): void;
}

export interface Rozmowa {
  /** Pokazuje moje zmiany od razu i wysyła je w tle jako jedną listę. */
  wykonaj(zmiany: Zmiana[]): void;
  /** Co właśnie rysuję. Pusta lista, gdy nic. */
  pokazRuch(elementy: ElementTablicy[]): void;
  patrzNa(obszar: Obrys): void;
  polaczPonownie(): void;
  /** Ekran już nie słucha. Połączenie zamyka się samo, gdy serwer odpowie na wszystkie moje zmiany. */
  zakoncz(): void;
}

/** Rozmowa należy do osoby o podanym nicku i tylko jako ona wysyła zmiany. */
export function utworzRozmowe(tablica: string, nick: string, elementy: Elementy, ekran: SluchaczeRozmowy): Rozmowa {
  let sluchacze: SluchaczeRozmowy | null = ekran;
  let stan = STAN_POCZATKOWY;
  /** Zapisane listy, o których miejscu wśród innych elementów dowiemy się dopiero z kawałków. */
  let bezKolejnosci: Lista[] = [];

  const kawalki = new Kawalki(elementy);
  const ruchInnych = new RuchInnych((kreski, zmieniony) => sluchacze?.poRuchuInnych(kreski, zmieniony));
  const lacze = utworzLacze(tablica, nick, { poEtapie, poWiadomosci, poOdmowie });
  const kolejka = new Kolejka({
    jestPolaczenie,
    wyslij: lacze.wyslij,
    zaDuza: ({ id }) => odrzuc(id),
  });
  const wyslij = (wiadomosc: DoSerwera) => lacze.wyslij(JSON.stringify(wiadomosc));
  const wyslijRuch = wysylanieKreski((czesc) => wyslij({ typ: "punkty", ...czesc }));
  const popros = najwyzejCo(ODSTEP_KAWALKOW, () => {
    if (jestPolaczenie()) wyslij(kawalki.popros());
  });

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
      wyslij(kawalki.popros());
      kolejka.wyslijOdNowa();
    } else {
      zmienStan({ etap, osoby: [] });
      ruchInnych.zostawTylko([]);
      zamknijGdySkonczone();
    }
  }

  function poOdmowie(powod: PowodOdmowy) {
    if (powod !== "sesja") sluchacze?.poKoncu({ powod, przepadly: !kolejka.pusta() });
    posprzataj();
  }

  function poWiadomosci(wiadomosc: OdSerwera) {
    switch (wiadomosc.typ) {
      case "osoby":
        zmienStan({ osoby: nicki(nick, wiadomosc.osoby) });
        ruchInnych.zostawTylko(wiadomosc.osoby.map(({ karta }) => karta));
        break;
      case "kawalek":
        kawalki.przyjmij(wiadomosc);
        ruchInnych.usun(wiadomosc.elementy.map(({ id }) => id));
        zdejmijBezKolejnosci();
        break;
      case "zmiana":
        elementy.przyjmij(wiadomosc.zmiany);
        kawalki.podniesWersje(wiadomosc.wersja);
        ruchInnych.usun(wiadomosc.zmiany.flatMap((zmiana) => (zmiana.operacja === "usun" ? [] : [zmiana.element.id])));
        break;
      case "potwierdzenie":
        potwierdz(wiadomosc.id, wiadomosc.kolejnosc);
        kawalki.podniesWersje(wiadomosc.wersja);
        break;
      case "blad":
        if (wiadomosc.id) odrzuc(wiadomosc.id);
        break;
      case "punkty":
        ruchInnych.dopisz(wiadomosc.karta, wiadomosc);
        break;
    }
  }

  function potwierdz(id: string, kolejnosc: Record<string, number> = {}) {
    const lista = kolejka.zdejmij(id);
    if (!lista) return;
    zmienStan({ odrzucono: false });
    // Usuwanie nie ma kolejności, więc jej brak świadczy o powtórce tylko przy dodanych i zmienionych elementach.
    if (lista.zmiany.every((zmiana) => zmiana.operacja === "usun" || zmiana.element.id in kolejnosc)) {
      elementy.zatwierdz(lista, kolejnosc);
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
    bezKolejnosci.forEach((lista) => elementy.wycofaj(lista));
    bezKolejnosci = [];
  }

  function odrzuc(id: string) {
    const lista = kolejka.zdejmij(id);
    if (!lista) return;
    elementy.wycofaj(lista);
    // Samo usuwanie zwykle przegrywa z kimś, kto przed chwilą wymazał to samo, więc nie ma o czym mówić.
    if (lista.zmiany.some(({ operacja }) => operacja !== "usun")) zmienStan({ odrzucono: true });
    zamknijGdySkonczone();
  }

  /** Po „rozłączono” połączyć może tylko osoba, a ona już wyszła. */
  function zamknijGdySkonczone() {
    if (!sluchacze && (kolejka.pusta() || stan.etap === "rozlaczono")) posprzataj();
  }

  function posprzataj() {
    window.removeEventListener("beforeunload", zapytajPrzedZamknieciem);
    ruchInnych.zostawTylko([]);
    lacze.zamknij();
  }

  function zapytajPrzedZamknieciem(zdarzenie: BeforeUnloadEvent) {
    if (!kolejka.pusta()) zdarzenie.preventDefault();
  }
  window.addEventListener("beforeunload", zapytajPrzedZamknieciem);

  return {
    wykonaj(zmiany) {
      const lista = { id: crypto.randomUUID(), zmiany };
      elementy.wykonaj(lista);
      kolejka.dodaj(lista);
    },
    pokazRuch([kreska]) {
      wyslijRuch(kreska);
    },
    patrzNa(obszar) {
      if (kawalki.ogladaj(kawalkiZZapasem(obszar))) popros();
    },
    polaczPonownie: lacze.polaczPonownie,
    zakoncz() {
      sluchacze = null;
      zamknijGdySkonczone();
    },
  };
}

function nicki(moj: string, osoby: Obecny[]): string[] {
  return [...new Set([moj, ...osoby.map(({ nick }) => nick)])];
}
