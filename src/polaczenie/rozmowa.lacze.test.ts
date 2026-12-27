/** Testy łącza rozmowy z serwerem: pierwsze połączenie i wczytywanie, wykrycie zerwania oraz kolejne próby powrotu. */
import { expect, it, vi } from "vitest";
import {
  AtrapaGniazda,
  EKRAN,
  fetchMock,
  gniazdo,
  minelo,
  odpowiedzNaPytanie,
  przygotujRozmowe,
  rozmowa,
  utrataSieci,
  zacznij,
} from "./rozmowa.atrapa";

przygotujRozmowe();

it("dopiero po pierwszej liście osób jest połączenie: ja pierwszy, każda osoba raz", async () => {
  const { stan } = zacznij();
  expect(gniazdo().adres).toBe(`${location.origin.replace("http", "ws")}/api/tablice/abc/ws`);
  expect(stan()).toBeUndefined();

  gniazdo().wpusc();

  const osoby = [{ konto: 2, nick: "kuba", kolor: 1 }, { konto: 1, nick: "ola", kolor: 0 }].map((o) => ({ ...o, znanyWidok: false }));
  expect(stan()).toEqual({ etap: "polaczono", osoby, mojKolor: 1, podazaZa: null, odrzucono: false, wczytuje: false });
  expect(gniazdo().wyslane).toMatchObject([{ typ: "kawalki", kawalki: expect.objectContaining({ length: 9 }) }]);
  await minelo(100);
  expect(gniazdo().wyslane.slice(1)).toEqual([{ typ: "widok", x: 0, y: 0, szerokosc: 100, wysokosc: 100, przyblizenie: 1, temu: 100 }]);
});

it("gdy serwer odpowie, zanim wiadomo, na co patrzę, o kawałki prosi dopiero po pierwszym widoku", () => {
  zacznij(null);
  gniazdo().wpusc();
  expect(gniazdo().wyslane).toEqual([]);

  rozmowa.patrzNa(EKRAN);

  expect(gniazdo().wyslane.filter(({ typ }) => typ === "kawalki")).toMatchObject([
    { kawalki: expect.objectContaining({ length: 9 }) },
  ]);
});

it("o wczytywaniu mówi po 400 ms, raz przy pojawieniu i raz przy zniknięciu, a zmiana widoku nie zaczyna odliczania od nowa", async () => {
  const { stan, stany } = zacznij();
  gniazdo().wpusc();
  await minelo(399);
  rozmowa.patrzNa({ x0: 20_000, y0: 0, x1: 20_100, y1: 100, przyblizenie: 1 });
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
