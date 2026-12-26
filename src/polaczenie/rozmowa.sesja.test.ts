/** Testy wygaśnięcia sesji w rozmowie z serwerem: niewysłane zmiany czekają na zalogowanie albo przepadają z wiadomością. */
import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useAutorNiewyslanych, useUtrata } from "./niewyslane";
import {
  AtrapaGniazda,
  gniazdo,
  minelo,
  odpowiedzNaPytanie,
  przygotujRozmowe,
  rozmowa,
  zacznij,
  zamykanieKartyPyta,
} from "./rozmowa.atrapa";
import { zaloguj } from "./sesja";

przygotujRozmowe();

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
