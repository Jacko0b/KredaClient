/** Testy rozmowy z serwerem na atrapie WebSocketu: potwierdzenia, wykrycie zerwania i powrót, odmowa, wygaśnięcie sesji i zamknięcie. */
import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Elementy, type MojaZmiana } from "../tablica/elementy";
import { kreskaZPunktow } from "../tablica/rodzaje/kreska";
import { useAutorNiewyslanych, useUtrata, zapomnijUtrate } from "./niewyslane";
import { utworzRozmowe, type StanRozmowy } from "./rozmowa";
import { zaloguj } from "./sesja";

const STYL = { kolor: "#f76c00", grubosc: 40, krycie: 100 };
const WSZEDZIE = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 };
const EKRAN = { x0: 0, y0: 0, x1: 100, y1: 100 }; // z zapasem 9 kawałków
const kreska = (id: string) => kreskaZPunktow(id, STYL, [{ x: 0, y: 0 }]);

class AtrapaGniazda {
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
      osoby: [{ karta: 1, nick: "ola" }, { karta: 2, nick }, { karta: 3, nick: "ola" }],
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

const gniazdo = () => AtrapaGniazda.otwarte.at(-1)!;
const fetchMock = vi.fn();

beforeEach(() => {
  AtrapaGniazda.otwarte = [];
  vi.useFakeTimers();
  vi.stubGlobal("WebSocket", AtrapaGniazda);
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(Math, "random").mockReturnValue(0.5); // bez odchylenia
});
let rozmowa: ReturnType<typeof utworzRozmowe>;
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

const wykonaj = (zmiana: MojaZmiana) => rozmowa.wykonaj({ id: crypto.randomUUID(), zmiany: [zmiana] });

function zacznij() {
  const elementy = new Elementy();
  const stany: StanRozmowy[] = [];
  const poKoncu = vi.fn();
  const poOdrzuceniu = vi.fn();
  rozmowa = utworzRozmowe("abc", "kuba", elementy, {
    poStanie: (stan) => stany.push(stan),
    poKoncu,
    poRuchuInnych: () => {},
    poOdrzuceniu,
  });
  rozmowa.patrzNa(EKRAN);
  return {
    stany,
    stan: () => stany.at(-1),
    poKoncu,
    poOdrzuceniu,
    widoczne: () => elementy.wObszarze(WSZEDZIE).map(({ id }) => id),
    dodaj: (id: string) => wykonaj({ operacja: "dodaj", element: kreska(id) }),
    usun: (id: string) => wykonaj({ operacja: "usun", id }),
  };
}

const odpowiedzNaPytanie = (status: number) =>
  fetchMock.mockImplementation(async () => new Response("{}", { status }));
const minelo = (ms: number) => vi.advanceTimersByTimeAsync(ms);

it("dopiero po pierwszej liście osób jest połączenie: ja pierwszy, każda osoba raz", () => {
  const { stan } = zacznij();
  expect(gniazdo().adres).toBe(`${location.origin.replace("http", "ws")}/api/tablice/abc/ws`);
  expect(stan()).toBeUndefined();

  gniazdo().wpusc();

  expect(stan()).toEqual({ etap: "polaczono", osoby: ["kuba", "ola"], odrzucono: false, wczytuje: false });
  expect(gniazdo().wyslane).toMatchObject([{ typ: "kawalki", kawalki: expect.objectContaining({ length: 9 }) }]);
});

it("o wczytywaniu mówi po 400 ms, raz przy pojawieniu i raz przy zniknięciu, a zmiana widoku nie zaczyna odliczania od nowa", async () => {
  const { stan, stany } = zacznij();
  gniazdo().wpusc();
  await minelo(399);
  rozmowa.patrzNa({ x0: 20_000, y0: 0, x1: 20_100, y1: 100 });
  expect(stan()).toMatchObject({ wczytuje: false });
  const przed = stany.length;
  await minelo(1);
  expect(stan()).toMatchObject({ wczytuje: true });
  await minelo(1000);
  expect(stany).toHaveLength(przed + 1);

  gniazdo().dajKawalki(1);

  expect(stan()).toMatchObject({ wczytuje: false });
  expect(stany).toHaveLength(przed + 2);
});

it("zerwanie połączenia kończy mówienie o wczytywaniu i odliczanie", async () => {
  const { stan } = zacznij();
  gniazdo().wpusc();
  await minelo(400);
  utrataSieci();
  expect(stan()).toMatchObject({ etap: "ponawianie", wczytuje: false });

  await minelo(500);
  gniazdo().wpusc();
  await minelo(399);
  utrataSieci();
  await minelo(1000);

  expect(stan()).toMatchObject({ etap: "ponawianie", wczytuje: false });
});

it("po zerwaniu wysyła listy bez potwierdzenia z tymi samymi identyfikatorami i prosi o różnice", async () => {
  const { stan, dodaj, widoczne } = zacznij();
  gniazdo().wpusc();
  gniazdo().dajKawalki(1);
  dodaj("potwierdzona");
  dodaj("niepotwierdzona");
  await minelo(100);
  const [pierwsza, druga] = gniazdo().listy();
  gniazdo().odbierz({ typ: "potwierdzenie", id: pierwsza.id, wersja: 2, kolejnosc: { potwierdzona: 1 } });

  gniazdo().onclose!({ code: 1001 });
  expect(stan()).toMatchObject({ etap: "ponawianie", osoby: [] });
  dodaj("bez polaczenia");
  expect(widoczne()).toEqual(["potwierdzona", "niepotwierdzona", "bez polaczenia"]);

  await minelo(500);
  gniazdo().wpusc();
  await minelo(100);
  expect(gniazdo().wyslane[0]).toMatchObject({ typ: "kawalki", kawalki: expect.arrayContaining([{ x: 0, y: 0, wersja: 2 }]) });
  expect(gniazdo().listy()).toMatchObject([{ id: druga.id }, { zmiany: [{ element: { id: "bez polaczenia" } }] }]);
});

it("lista zapisana przed zerwaniem nie znika z ekranu, a po wczytaniu kawałków rozstrzyga serwer", async () => {
  const { dodaj, widoczne } = zacznij();
  gniazdo().wpusc();
  gniazdo().dajKawalki(1);
  dodaj("zostala");
  dodaj("wymazana w miedzyczasie");
  await minelo(100);
  gniazdo().onclose!({ code: 1006 });
  await minelo(500);
  gniazdo().wpusc();
  await minelo(100);

  for (const { id } of gniazdo().listy()) gniazdo().odbierz({ typ: "potwierdzenie", id, wersja: 3 });
  expect(widoczne()).toEqual(["zostala", "wymazana w miedzyczasie"]);
  gniazdo().dajKawalki(4, [{ ...kreska("zostala"), kolejnosc: 1, wersja: 2 }]);

  expect(widoczne()).toEqual(["zostala"]);
});

it("po potwierdzeniu samego usuwania, które ma pustą kolejność, element nie wraca", async () => {
  const { usun, widoczne } = zacznij();
  gniazdo().wpusc();
  gniazdo().dajKawalki(1, [{ ...kreska("a"), kolejnosc: 1, wersja: 1 }]);

  usun("a");
  await minelo(20);
  gniazdo().odbierz({ typ: "potwierdzenie", id: gniazdo().listy()[0].id, wersja: 2, kolejnosc: {} });

  expect(widoczne()).toEqual([]);
});

it("odrzucona zmiana znika i jest o niej komunikat do następnego potwierdzenia, także przy samym usuwaniu", async () => {
  const { stan, dodaj, usun, widoczne, poOdrzuceniu } = zacznij();
  gniazdo().wpusc();
  const odrzucOstatnia = () => gniazdo().odbierz({ typ: "blad", id: gniazdo().listy().at(-1)!.id, powod: "nie" });

  dodaj("a");
  await minelo(20);
  odrzucOstatnia();
  expect(widoczne()).toEqual([]);
  expect(poOdrzuceniu.mock.calls).toEqual([[gniazdo().listy()[0].id]]);
  expect(stan()).toMatchObject({ odrzucono: true });

  dodaj("b");
  await minelo(20);
  gniazdo().odbierz({ typ: "potwierdzenie", id: gniazdo().listy().at(-1)!.id, wersja: 1, kolejnosc: { b: 1 } });
  expect(stan()).toMatchObject({ odrzucono: false });

  usun("b");
  await minelo(20);
  odrzucOstatnia();
  expect(widoczne()).toEqual(["b"]);
  expect(stan()).toMatchObject({ odrzucono: true });
});

it("listy większej niż wiadomość nie wysyła, bo serwer zerwałby połączenie", async () => {
  const { stan, widoczne, dodaj, poOdrzuceniu } = zacznij();
  gniazdo().wpusc();
  const punkty = Array.from({ length: 10_000 }, (_, i) => ({ x: i * 100, y: 0 }));

  rozmowa.wykonaj({ id: "za duza", zmiany: [{ operacja: "dodaj", element: kreskaZPunktow("a", STYL, punkty) }] });
  dodaj("b");
  await minelo(100);

  expect(gniazdo().listy()).toMatchObject([{ zmiany: [{ element: { id: "b" } }] }]);
  expect(widoczne()).toEqual(["b"]);
  expect(stan()).toMatchObject({ odrzucono: true });
  expect(poOdrzuceniu.mock.calls).toEqual([["za duza"]]);
});

it("wiele zmian naraz mieści się w limicie wiadomości na sekundę", async () => {
  const { dodaj } = zacznij();
  gniazdo().wpusc();
  for (let i = 0; i < 200; i++) dodaj(`${i}`);

  await minelo(1000);
  expect(gniazdo().listy().length).toBeLessThanOrEqual(51);
  await minelo(4000);
  expect(gniazdo().listy()).toHaveLength(200);
});

it("próbuje coraz rzadziej, a po powrocie sieci od razu", async () => {
  odpowiedzNaPytanie(503);
  const { stan } = zacznij();
  for (const odstep of [500, 1000, 2000, 4000, 8000, 15000, 15000]) {
    const przed = AtrapaGniazda.otwarte.length;
    gniazdo().onclose!({ code: 1006 });
    await minelo(odstep - 1);
    expect(AtrapaGniazda.otwarte).toHaveLength(przed);
    await minelo(1);
    expect(AtrapaGniazda.otwarte).toHaveLength(przed + 1);
  }
  expect(stan()).toMatchObject({ etap: "ponawianie" });

  gniazdo().onclose!({ code: 1006 });
  await minelo(0);
  const przed = AtrapaGniazda.otwarte.length;
  window.dispatchEvent(new Event("online"));
  expect(AtrapaGniazda.otwarte).toHaveLength(przed + 1);
  await minelo(29_000); // po 30 sekundach bez odpowiedzi skończyłaby się sama próba
  expect(AtrapaGniazda.otwarte, "bez drugiej próby z dawnego odliczania").toHaveLength(przed + 1);
});

const utrataSieci = () => window.dispatchEvent(new Event("offline"));

it.each([
  { sygnal: "po zdarzeniu offline", utrac: async () => utrataSieci() },
  { sygnal: "po 30 sekundach ciszy", utrac: () => minelo(30_000) },
])("$sygnal łączy się ponownie bez czekania na zamknięcie gniazda, a jego spóźnione zdarzenia pomija", async ({ utrac }) => {
  const { stan, dodaj, widoczne } = zacznij();
  gniazdo().wpusc();
  const porzucone = gniazdo();

  await utrac();
  expect(stan()).toMatchObject({ etap: "ponawianie", osoby: [] });
  expect(porzucone.close).toHaveBeenCalled();
  dodaj("bez polaczenia");

  porzucone.wpusc();
  porzucone.onclose!({ code: 1005 });
  utrataSieci();
  expect(stan()).toMatchObject({ etap: "ponawianie", osoby: [] });
  await minelo(499);
  expect(AtrapaGniazda.otwarte).toHaveLength(1);
  await minelo(1);
  expect(AtrapaGniazda.otwarte).toHaveLength(2);
  await minelo(20_000);
  expect(AtrapaGniazda.otwarte, "jedna próba, a nie kilka").toHaveLength(2);
  expect(fetchMock, "serwer nie odmówił, więc nie ma o co pytać").not.toHaveBeenCalled();

  gniazdo().wpusc();
  await minelo(100);
  expect(stan()).toMatchObject({ etap: "polaczono" });
  expect(gniazdo().listy()).toHaveLength(1);
  expect(widoczne()).toEqual(["bez polaczenia"]);
});

it("puls utrzymuje połączenie, a karta na niego nie odpowiada", async () => {
  const { stan } = zacznij();
  gniazdo().wpusc();
  await minelo(100);
  const przed = gniazdo().wyslane.length;

  for (let i = 0; i < 12; i++) {
    await minelo(10_000);
    gniazdo().odbierz({ typ: "puls" });
  }

  expect(stan()).toMatchObject({ etap: "polaczono" });
  expect(AtrapaGniazda.otwarte).toHaveLength(1);
  expect(gniazdo().wyslane).toHaveLength(przed);
});

it("próba, na którą nikt nie odpowiada, kończy się po 30 sekundach i ustępuje następnej", async () => {
  const { stan } = zacznij();
  await minelo(29_999);
  expect(stan()).toBeUndefined();
  await minelo(1);
  expect(stan()).toMatchObject({ etap: "ponawianie" });
  await minelo(500 + 30_000 + 1000);
  expect(AtrapaGniazda.otwarte).toHaveLength(3);
});

it("pytanie o dostęp, na które nikt nie odpowiada, nie zatrzymuje prób", async () => {
  const limit = new AbortController();
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(limit.signal);
  fetchMock.mockImplementation(
    (_: string, { signal }: RequestInit) =>
      new Promise((_, odrzuc) => signal!.addEventListener("abort", () => odrzuc(signal!.reason))),
  );
  zacznij();
  gniazdo().onclose!({ code: 1006 });
  await minelo(20_000);
  expect(AtrapaGniazda.otwarte).toHaveLength(1);

  expect(timeout).toHaveBeenCalledWith(30_000);
  limit.abort();
  await minelo(500);
  expect(AtrapaGniazda.otwarte).toHaveLength(2);
});

it.each([
  { polaczony: true, kod: 1008, odpowiedz: 404 },
  { polaczony: false, kod: 1006, odpowiedz: 404 },
])("po odmowie $odpowiedz (kod $kod) nie próbuje dalej", async ({ polaczony, kod, odpowiedz }) => {
  odpowiedzNaPytanie(odpowiedz);
  const { poKoncu, dodaj } = zacznij();
  if (polaczony) gniazdo().wpusc();
  dodaj("a");

  gniazdo().onclose!({ code: kod });
  await minelo(60_000);

  expect(AtrapaGniazda.otwarte).toHaveLength(1);
  expect(poKoncu.mock.calls).toEqual([[{ powod: "tablica", przepadly: true }]]);
});

const zamykanieKartyPyta = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));

it.each([
  { kiedy: "przy pierwszym połączeniu", bylPolaczony: false, wyszedl: false },
  { kiedy: "po zerwaniu", bylPolaczony: true, wyszedl: false },
  { kiedy: "po zerwaniu i wyjściu z tablicy", bylPolaczony: true, wyszedl: true },
])("$kiedy jako inna osoba nic nie wysyła i kończy rozmowę", async ({ bylPolaczony, wyszedl }) => {
  const { stan, poKoncu, dodaj } = zacznij();
  if (bylPolaczony) {
    gniazdo().wpusc();
    gniazdo().onclose!({ code: 1006 });
  }
  dodaj("a");
  if (wyszedl) rozmowa.zakoncz();
  await minelo(500);

  const ostatnie = gniazdo();
  ostatnie.wpusc("ola");
  await minelo(60_000);

  expect(ostatnie.wyslane).toEqual([]);
  expect(ostatnie.close).toHaveBeenCalled();
  expect(gniazdo(), "bez następnych prób").toBe(ostatnie);
  expect(zamykanieKartyPyta()).toBe(false);
  expect(stan()?.etap).not.toBe("polaczono");
  expect(poKoncu.mock.calls).toEqual(wyszedl ? [] : [[{ powod: "osoba", przepadly: true }]]);
});

it("gdy serwer zabronił wracać, a dostęp jest, czeka na przycisk", async () => {
  odpowiedzNaPytanie(200);
  const { stan } = zacznij();
  gniazdo().wpusc();

  gniazdo().onclose!({ code: 1008 });
  utrataSieci();
  await minelo(60_000);
  expect(stan()).toMatchObject({ etap: "rozlaczono" });
  expect(AtrapaGniazda.otwarte).toHaveLength(1);

  rozmowa.polaczPonownie();
  expect(AtrapaGniazda.otwarte).toHaveLength(2);
  gniazdo().wpusc();
  expect(stan()).toMatchObject({ etap: "polaczono" });
});

it("po wyjściu z tablicy zamyka połączenie dopiero, gdy serwer potwierdzi zmiany, i do tej pory pyta przy zamykaniu karty", async () => {
  const { dodaj } = zacznij();
  gniazdo().wpusc();
  dodaj("a");
  await minelo(100);

  rozmowa.zakoncz();
  expect(gniazdo().close).not.toHaveBeenCalled();
  expect(zamykanieKartyPyta()).toBe(true);

  gniazdo().odbierz({ typ: "potwierdzenie", id: gniazdo().listy()[0].id, wersja: 1, kolejnosc: { a: 1 } });
  expect(gniazdo().close).toHaveBeenCalled();
  expect(zamykanieKartyPyta()).toBe(false);
});

it("element usunięty i przywrócony tuż przed zerwaniem zostaje, gdy serwer potwierdza obie listy jako powtórki", async () => {
  const { usun, widoczne } = zacznij();
  const a = { ...kreska("a"), kolejnosc: 1 };
  gniazdo().wpusc();
  gniazdo().dajKawalki(1, [a]);
  usun("a");
  wykonaj({ operacja: "dodaj", id: "a" });
  await minelo(100);
  gniazdo().onclose!({ code: 1006 });
  await minelo(500);
  gniazdo().wpusc();
  await minelo(100);

  gniazdo().dajKawalki(3, [a]);
  for (const { id } of gniazdo().listy()) gniazdo().odbierz({ typ: "potwierdzenie", id, wersja: 3 });

  expect(widoczne()).toEqual(["a"]);
});

const autorNiewyslanych = () => renderHook(useAutorNiewyslanych).result.current;
const utrata = () => renderHook(useUtrata).result.current;

/** Serwer kończy sesję, a ekran logowania zastępuje tablicę. */
async function wygasniecieSesji() {
  odpowiedzNaPytanie(401);
  gniazdo().onclose!({ code: 1008 });
  await minelo(0);
  rozmowa.zakoncz();
}

async function logowanie() {
  odpowiedzNaPytanie(200);
  await zaloguj("ktokolwiek", "haslo");
}

it("bez niewysłanych zmian wygaśnięcie sesji kończy rozmowę na stałe", async () => {
  const { poKoncu } = zacznij();
  gniazdo().wpusc();

  await wygasniecieSesji();
  expect(autorNiewyslanych()).toBeNull();
  await logowanie();

  expect(AtrapaGniazda.otwarte).toHaveLength(1);
  expect(poKoncu, "o braku sesji mówi ekran logowania").not.toHaveBeenCalled();
});

it("po wygaśnięciu sesji nie próbuje do zalogowania, a potem wysyła zmiany, także gdy sesja wygaśnie drugi raz", async () => {
  const { dodaj } = zacznij();
  gniazdo().wpusc();
  dodaj("a");
  await minelo(100);
  const [{ id }] = gniazdo().listy();

  for (const proby of [1, 2]) {
    await wygasniecieSesji();
    window.dispatchEvent(new Event("online"));
    document.dispatchEvent(new Event("visibilitychange"));
    await minelo(60_000);
    expect(AtrapaGniazda.otwarte).toHaveLength(proby);
    expect(autorNiewyslanych()).toBe("kuba");
    expect(zamykanieKartyPyta()).toBe(true);
    await logowanie();
    expect(AtrapaGniazda.otwarte).toHaveLength(proby + 1);
  }

  gniazdo().wpusc();
  await minelo(100);
  expect(gniazdo().listy()).toMatchObject([{ id }]);
  gniazdo().odbierz({ typ: "potwierdzenie", id, wersja: 1, kolejnosc: { a: 1 } });
  expect(gniazdo().close).toHaveBeenCalled();
  expect(autorNiewyslanych()).toBeNull();
  expect(zamykanieKartyPyta()).toBe(false);
  expect(utrata()).toBeNull();
});

it.each([
  { co: "zalogowano inną osobę", powod: "osoba", odpowiedz: () => gniazdo().wpusc("ola"), listy: 0 },
  {
    co: "konto nie ma dostępu do tablicy",
    powod: "tablica",
    odpowiedz: () => {
      odpowiedzNaPytanie(404);
      gniazdo().onclose!({ code: 1006 });
    },
    listy: 0,
  },
  {
    co: "serwer odrzucił listę",
    powod: "serwer",
    odpowiedz: async () => {
      gniazdo().wpusc();
      await minelo(100);
      gniazdo().odbierz({ typ: "blad", id: gniazdo().listy()[0].id, powod: "nie" });
    },
    listy: 1,
  },
  {
    co: "serwer zabronił wracać",
    powod: "serwer",
    odpowiedz: () => {
      gniazdo().wpusc();
      gniazdo().onclose!({ code: 1008 });
    },
    listy: 0,
  },
])("gdy po zalogowaniu $co, zmiany przepadają i zostaje o tym wiadomość", async ({ powod, odpowiedz, listy }) => {
  const { dodaj } = zacznij();
  dodaj("a");
  await wygasniecieSesji();
  await logowanie();

  await odpowiedz();
  await minelo(60_000);

  expect(utrata()).toEqual({ nick: "kuba", powod });
  expect(gniazdo().listy()).toHaveLength(listy);
  expect(AtrapaGniazda.otwarte, "bez następnych prób").toHaveLength(2);
  expect(autorNiewyslanych()).toBeNull();
  expect(zamykanieKartyPyta()).toBe(false);
});
