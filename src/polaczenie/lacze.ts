/**
 * Połączenie WebSocket z jedną tablicą, które po zerwaniu samo wraca. Decyduje, kiedy uznać je za zerwane, kiedy łączyć się
 * ponownie, a kiedy przestać.
 * Treści wiadomości nie zna, poza tą, po której wiadomo, że serwer wpuścił nas na tablicę.
 */
import { KOD_ODMOWY, mojNick, type OdSerwera } from "./protokol";
import { adresTablicy, pobierzTablice } from "./tablice";
import { kodOdmowy } from "./zapytanie";

export type EtapLacza = "laczenie" | "polaczono" | "ponawianie" | "rozlaczono";

/** Brak dostępu do tablicy, brak sesji albo inna osoba zalogowana w tej przeglądarce. */
export type PowodOdmowy = "tablica" | "sesja" | "osoba";

export interface SluchaczeLacza {
  poEtapie(etap: EtapLacza): void;
  poWiadomosci(wiadomosc: OdSerwera): void;
  /** Koniec prób. */
  poOdmowie(powod: PowodOdmowy): void;
}

export interface Lacze {
  /** Wysyła, jeśli jest połączenie. Bez niego wiadomość przepada. */
  wyslij(tekst: string): void;
  polaczPonownie(): void;
  zamknij(): void;
}

const ODSTEPY = [500, 1000, 2000, 4000, 8000, 15000];
const ODCHYLENIE = 0.2; // po restarcie serwera nie wracają dzięki temu wszyscy naraz

/** Serwer odzywa się częściej (`puls`), ale na wolnym łączu duża porcja kawałka idzie długo i dopiero cała jest wiadomością. */
const NAJDLUZSZA_CISZA = 30_000;

/** `nick` to osoba, w której imieniu rozmawiamy. Każde nowe połączenie należy do tej, która jest akurat zalogowana. */
export function utworzLacze(tablica: string, nick: string, { poEtapie, poWiadomosci, poOdmowie }: SluchaczeLacza): Lacze {
  const adres = `${location.origin.replace(/^http/, "ws")}${adresTablicy(tablica)}/ws`;
  const sluchanie = new AbortController();
  let etap: EtapLacza = "laczenie";
  // Zdarzenia i odpowiedzi dotyczące poprzedniego gniazda nic już nie znaczą.
  let gniazdo: WebSocket | null = null;
  let nieudane = 0;
  let nastepnaProba: ReturnType<typeof setTimeout> | undefined;
  let koniecCiszy: ReturnType<typeof setTimeout> | undefined;

  function zmienEtap(nowy: EtapLacza) {
    etap = nowy;
    poEtapie(nowy);
  }

  function polacz() {
    odlaczGniazdo();
    clearTimeout(nastepnaProba);
    const nowe = new WebSocket(adres);
    gniazdo = nowe;
    pilnujCiszy();
    nowe.onmessage = ({ data }) => {
      if (gniazdo !== nowe) return;
      pilnujCiszy();
      const wiadomosc: OdSerwera = JSON.parse(data);
      if (etap !== "polaczono" && wiadomosc.typ === "osoby") {
        if (mojNick(wiadomosc) !== nick) {
          odmow("osoba");
          return;
        }
        nieudane = 0;
        zmienEtap("polaczono");
      }
      poWiadomosci(wiadomosc);
    };
    nowe.onclose = ({ code }) => {
      if (gniazdo === nowe) void poZamknieciu(nowe, code);
    };
  }

  function pilnujCiszy() {
    clearTimeout(koniecCiszy);
    koniecCiszy = setTimeout(uznajZaZerwane, NAJDLUZSZA_CISZA);
  }

  function odlaczGniazdo() {
    clearTimeout(koniecCiszy);
    const odlaczane = gniazdo;
    gniazdo = null;
    odlaczane?.close();
  }

  /** Nie czeka na `onclose`, bo bez sieci przeglądarka zgłasza je dopiero po jej powrocie. */
  function uznajZaZerwane() {
    odlaczGniazdo();
    zmienEtap("ponawianie");
    zaplanujProbe();
  }

  function poUtracieSieci() {
    if (etap === "laczenie" || etap === "polaczono") uznajZaZerwane();
  }

  function zaplanujProbe() {
    const odstep = ODSTEPY[Math.min(nieudane++, ODSTEPY.length - 1)];
    nastepnaProba = setTimeout(polacz, odstep * (1 + ODCHYLENIE * (2 * Math.random() - 1)));
  }

  async function poZamknieciu(zamkniete: WebSocket, kod: number) {
    clearTimeout(koniecCiszy);
    const bylPolaczony = etap === "polaczono";
    zmienEtap("ponawianie");
    // Przeglądarka nie mówi, dlaczego połączenie się nie otworzyło, więc trzeba zapytać o samą tablicę.
    if (!bylPolaczony || kod === KOD_ODMOWY) {
      const odpowiedz = await sprawdzDostep(tablica);
      if (gniazdo !== zamkniete) return;
      if (odpowiedz === 404 || odpowiedz === 401) {
        odmow(odpowiedz === 404 ? "tablica" : "sesja");
        return;
      }
      if (odpowiedz === 200 && kod === KOD_ODMOWY) {
        zmienEtap("rozlaczono");
        return;
      }
    }
    zaplanujProbe();
  }

  function odmow(powod: PowodOdmowy) {
    zamknij();
    poOdmowie(powod);
  }

  /** Gdy wróciła sieć albo osoba, nie ma na co czekać. */
  function sprobujOdRazu() {
    if (etap === "ponawianie") polacz();
  }

  function zamknij() {
    sluchanie.abort();
    clearTimeout(nastepnaProba);
    odlaczGniazdo();
  }

  window.addEventListener("offline", poUtracieSieci, { signal: sluchanie.signal });
  window.addEventListener("online", sprobujOdRazu, { signal: sluchanie.signal });
  document.addEventListener("visibilitychange", () => !document.hidden && sprobujOdRazu(), { signal: sluchanie.signal });
  polacz();

  return {
    wyslij(tekst) {
      if (etap === "polaczono") gniazdo?.send(tekst);
    },
    polaczPonownie() {
      zmienEtap("ponawianie");
      polacz();
    },
    zamknij,
  };
}

/** Kod odpowiedzi serwera na pytanie o tablicę albo null, gdy nie odpowiada. */
async function sprawdzDostep(tablica: string): Promise<number | null> {
  try {
    await pobierzTablice(tablica, AbortSignal.timeout(NAJDLUZSZA_CISZA));
    return 200;
  } catch (blad) {
    return kodOdmowy(blad);
  }
}
