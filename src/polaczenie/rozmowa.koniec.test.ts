/** Testy końca rozmowy z serwerem: odmowa dostępu, inna osoba, zakaz powrotu i wyjście z tablicy z niewysłanymi zmianami. */
import { expect, it } from "vitest";
import {
  AtrapaGniazda,
  gniazdo,
  minelo,
  odpowiedzNaPytanie,
  przygotujRozmowe,
  rozmowa,
  utrataSieci,
  zacznij,
  zamykanieKartyPyta,
} from "./rozmowa.atrapa";

przygotujRozmowe();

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
