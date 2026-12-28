/**
 * Kolejka obrazów do dodania: każdy plik po kolei sprawdza, wysyła i dopiero gdy serwer go ma, oddaje na tablicę.
 * Mówi ekranowi, co się właśnie dzieje i czego nie udało się dodać.
 */
import { kodOdmowy, Odmowa } from "../polaczenie/zapytanie";
import type { PlikObrazu } from "../tablica/miejsceObrazu";
import { ZlyPlik } from "./przygotowanie";
import { zdanieOBledzie, zdanieONieudanych } from "./zdania";

export interface Postep {
  etap: "przygotowanie" | "wysylanie" | "zapisywanie";
  /** Ile obecnego pliku już wysłano, od 0 do 100. */
  procent: number;
  /** Który to plik i ile ich jest razem z tymi, które czekają. */
  numer: number;
  ile: number;
}

export interface StanDodawania {
  /** Null, gdy nic się nie wysyła. */
  postep: Postep | null;
  /** Zdanie o tym, czego nie udało się dodać. */
  blad: string | null;
  /** Czy ostatnio skończona kolejka dodała choć jeden obraz. */
  dodano: boolean;
}

export const NIC_SIE_NIE_DZIEJE: StanDodawania = { postep: null, blad: null, dodano: false };

interface OtoczenieDodawania {
  /** Błąd `ZlyPlik` znaczy, że pliku nie da się dodać. */
  przygotuj(plik: Blob): Promise<PlikObrazu>;
  /** Kończy się, gdy tablica ma plik, i zwraca obraz do wstawienia. Podaje, ile procent wysłano. */
  wyslij(obraz: PlikObrazu, poPostepie: (procent: number) => void, sygnal: AbortSignal): Promise<PlikObrazu>;
  /** Kładzie przyjęty obraz na tablicy. `ktory` liczy od zera obrazy dodane przez tę kolejkę. */
  wstaw(obraz: PlikObrazu, ktory: number): void;
  poStanie(stan: StanDodawania): void;
}

export type Dodawanie = ReturnType<typeof utworzDodawanie>;

export function utworzDodawanie({ przygotuj, wyslij, wstaw, poStanie }: OtoczenieDodawania) {
  let stan = NIC_SIE_NIE_DZIEJE;
  let czekajace: Blob[] = [];
  /** Przerywa trwającą kolejkę. Null, gdy żadna nie trwa. */
  let przerwanie: AbortController | null = null;

  function zmien(zmiana: Partial<StanDodawania>) {
    stan = { ...stan, ...zmiana };
    poStanie(stan);
  }

  async function oproznij(sygnal: AbortSignal) {
    let dodane = 0;
    let nieudane = 0;
    for (let numer = 1; czekajace.length > 0; numer++) {
      const plik = czekajace.shift()!;
      const pokaz = (etap: Postep["etap"], procent: number) => {
        if (!sygnal.aborted) zmien({ postep: { etap, procent, numer, ile: numer + czekajace.length } });
      };
      let obraz: PlikObrazu;
      try {
        pokaz("przygotowanie", 0);
        const przygotowany = await przygotuj(plik);
        sygnal.throwIfAborted();
        obraz = await wyslij(przygotowany, (procent) => pokaz(procent < 100 ? "wysylanie" : "zapisywanie", procent), sygnal);
        sygnal.throwIfAborted();
      } catch (blad) {
        if (sygnal.aborted) return;
        nieudane++;
        // Bez połączenia albo prawa do tablicy następne też by nie przeszły.
        if (!dotyczyTylkoPliku(blad)) nieudane += czekajace.splice(0).length;
        const zdanie = await zdanieOBledzie(blad);
        if (sygnal.aborted) return;
        if (!brakPrawa(blad)) zmien({ blad: zdanieONieudanych(nieudane, zdanie) });
        continue;
      }
      wstaw(obraz, dodane++);
    }
    przerwanie = null;
    zmien({ postep: null, dodano: dodane > 0 });
  }

  return {
    /** Dołącza pliki do trwającej kolejki albo zaczyna nową. */
    dodaj(pliki: Blob[]) {
      czekajace.push(...pliki);
      zmien({ blad: null, postep: stan.postep && { ...stan.postep, ile: stan.postep.ile + pliki.length } });
      if (przerwanie) return;
      przerwanie = new AbortController();
      void oproznij(przerwanie.signal);
    },
    /** Przerywa obecny plik i porzuca następne. */
    anuluj() {
      przerwanie?.abort();
      przerwanie = null;
      czekajace = [];
      zmien({ postep: null, dodano: false });
    },
    zamknijBlad: () => zmien({ blad: null }),
  };
}

/** O braku sesji i dostępu do tablicy mówią całe ekrany, które ją zastępują. */
function brakPrawa(blad: unknown): boolean {
  return [401, 404].includes(kodOdmowy(blad) ?? 0);
}

function dotyczyTylkoPliku(blad: unknown): boolean {
  return blad instanceof ZlyPlik || (blad instanceof Odmowa && !brakPrawa(blad));
}
