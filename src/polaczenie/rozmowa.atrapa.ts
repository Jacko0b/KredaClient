/**
 * Wspólne przygotowanie testów rozmowy z serwerem: atrapa WebSocketu, udawane zegar i `fetch`, rozpoczęcie rozmowy
 * i sprzątanie po teście.
 */
import { afterEach, beforeEach, vi } from "vitest";
import { Elementy, type MojaZmiana } from "../tablica/elementy";
import { WSZYSTKO } from "../tablica/geometria";
import type { CudzyKursor } from "../tablica/kursory";
import { kreskaZPunktow } from "../tablica/rodzaje/kreska";
import type { Ogladany } from "../tablica/widok";
import { zapomnijUtrate } from "./niewyslane";
import { utworzRozmowe, type StanRozmowy } from "./rozmowa";

export const STYL = { kolor: "#f76c00", grubosc: 40, krycie: 100 };
export const EKRAN = { x0: 0, y0: 0, x1: 100, y1: 100, przyblizenie: 1 }; // z zapasem 9 kawałków
export const kreska = (id: string) => kreskaZPunktow(id, STYL, [{ x: 0, y: 0 }]);

export class AtrapaGniazda {
  static otwarte: AtrapaGniazda[] = [];
  onmessage?: (zdarzenie: { data: string }) => void;
  onclose?: (zdarzenie: { code: number }) => void;
  wyslane: Record<string, unknown>[] = [];
  close = vi.fn();
  readonly adres: string;
  constructor(adres: string) {
    this.adres = adres;
    AtrapaGniazda.otwarte.push(this);
  }
  send(tekst: string) {
    this.wyslane.push(JSON.parse(tekst));
  }
  odbierz(wiadomosc: object) {
    this.onmessage?.({ data: JSON.stringify(wiadomosc) });
  }
  listy() {
    return this.wyslane.filter(({ typ }) => typ === "zmiana");
  }
  /** Serwer wpuszcza kartę 2 na tablicę, na której jest już Ola w dwóch kartach. Rozmowę zaczął Kuba. */
  wpusc(nick = "kuba") {
    this.odbierz({
      typ: "osoby",
      ty: 2,
      osoby: [
        { karta: 1, konto: 1, nick: "ola", kolor: 0 },
        { karta: 2, konto: 2, nick, kolor: 1 },
        { karta: 3, konto: 1, nick: "ola", kolor: 0 },
      ],
    });
  }
  /** Odpowiada na prośbę o kawałki. */
  dajKawalki(wersja: number, elementy: object[] = []) {
    const prosba = this.wyslane.filter(({ typ }) => typ === "kawalki").at(-1)!;
    for (const { x, y } of prosba.kawalki as { x: number; y: number }[]) {
      this.odbierz({ typ: "kawalek", x, y, wersja, odNowa: wersja === 1, dalej: false, elementy, usuniete: [] });
    }
  }
}

export const gniazdo = () => AtrapaGniazda.otwarte.at(-1)!;
export const fetchMock = vi.fn();
export let rozmowa: ReturnType<typeof utworzRozmowe>;

/** Każdy plik testów rozmowy woła to raz, przed testami. */
export function przygotujRozmowe() {
  beforeEach(() => {
    AtrapaGniazda.otwarte = [];
    vi.useFakeTimers();
    vi.stubGlobal("WebSocket", AtrapaGniazda);
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(Math, "random").mockReturnValue(0.5); // bez odchylenia
  });
  afterEach(async () => {
    // Rozmowa z niepotwierdzonymi zmianami trwa także po `zakoncz`, więc kończy ją dopiero odmowa serwera.
    odpowiedzNaPytanie(404);
    gniazdo().onclose!({ code: 1008 });
    await minelo(0);
    zapomnijUtrate();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });
}

export const wykonaj = (zmiana: MojaZmiana) => rozmowa.wykonaj({ id: crypto.randomUUID(), zmiany: [zmiana] });

/** Bez `ekran` płótno jeszcze nie wie, na co patrzy. */
export function zacznij(ekran: Ogladany | null = EKRAN) {
  const elementy = new Elementy();
  const stany: StanRozmowy[] = [];
  const poKoncu = vi.fn();
  const poOdrzuceniu = vi.fn();
  const poCeluPodazania = vi.fn();
  /** Widoczne cudze kursory, według numeru karty. */
  const kursory = new Map<number, CudzyKursor>();
  rozmowa = utworzRozmowe("abc", "kuba", elementy, {
    poStanie: (stan) => stany.push(stan),
    poNazwie: () => {},
    poKoncu,
    poRuchuInnych: () => {},
    slady: { pokaz: () => {}, zostawTylko: () => {} },
    poCeluPodazania,
    kursory: {
      pokaz: (kursor) => kursory.set(kursor.karta, kursor),
      schowaj: (karta) => kursory.delete(karta),
    },
    poOdrzuceniu,
  });
  if (ekran) rozmowa.patrzNa(ekran);
  return {
    stany,
    stan: () => stany.at(-1),
    poKoncu,
    poOdrzuceniu,
    poCeluPodazania,
    kursory,
    widoczne: () => elementy.wObszarze(WSZYSTKO).map(({ id }) => id),
    dodaj: (id: string) => wykonaj({ operacja: "dodaj", element: kreska(id) }),
    usun: (id: string) => wykonaj({ operacja: "usun", id }),
  };
}

export const odpowiedzNaPytanie = (status: number) =>
  fetchMock.mockImplementation(async () => new Response("{}", { status }));
export const minelo = (ms: number) => vi.advanceTimersByTimeAsync(ms);
export const utrataSieci = () => window.dispatchEvent(new Event("offline"));
export const zamykanieKartyPyta = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
