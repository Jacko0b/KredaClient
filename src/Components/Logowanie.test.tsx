/** Testy formularza logowania: komunikaty, także o niewysłanych zmianach, zachowanie pól po błędzie i blokada na czas czekania. */
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dodajNadawce, usunNadawce } from "../polaczenie/niewyslane";
import type { Sesja } from "../polaczenie/sesja";
import { Logowanie } from "./Logowanie";

const fetchMock = vi.fn();

beforeEach(() => vi.stubGlobal("fetch", fetchMock));

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

function pokaz(sesja: Sesja = "brak", adres = "/", nieMamKonta?: () => void) {
  render(
    <MemoryRouter initialEntries={[adres]}>
      <Logowanie sesja={sesja} nieMamKonta={nieMamKonta} />
    </MemoryRouter>,
  );
}

const nick = () => screen.getByLabelText<HTMLInputElement>("Nick");
const haslo = () => screen.getByLabelText<HTMLInputElement>("Hasło");

async function wyslij() {
  const osoba = userEvent.setup();
  await osoba.type(nick(), " ola ");
  await osoba.type(haslo(), "tajne haslo{Enter}");
}

it.each([
  { sesja: "brak", adres: "/", tekst: undefined },
  { sesja: "brak", adres: "/tablica/abc", tekst: "Zaloguj się, aby otworzyć tablicę." },
  { sesja: "wygasla", adres: "/tablica/abc", tekst: "Sesja wygasła. Zaloguj się ponownie." },
  { sesja: "wylogowana", adres: "/tablica/abc", tekst: "Wylogowano. Zaloguj się ponownie." },
] as const)("sesja $sesja pod $adres: $tekst", ({ sesja, adres, tekst }) => {
  pokaz(sesja, adres);

  expect(screen.queryByRole("status")?.textContent).toBe(tekst);
});

it("bez hasła nie wysyła żądania i wskazuje puste pole", async () => {
  pokaz();

  await userEvent.type(nick(), "ola{Enter}");

  expect(screen.getByRole("alert").textContent).toContain("Wpisz nick i hasło.");
  expect(document.activeElement).toBe(haslo());
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each([
  { odpowiedz: new Response(null, { status: 401 }), tekst: "Nieprawidłowy nick lub hasło.", zostaje: "" },
  {
    odpowiedz: new Response(null, { status: 429, headers: { "Retry-After": "7" } }),
    tekst: "Za dużo prób. Spróbuj ponownie za 7 s.",
    zostaje: "tajne haslo",
  },
  {
    odpowiedz: new Response(null, { status: 429 }),
    tekst: "Za dużo prób. Spróbuj ponownie później.",
    zostaje: "tajne haslo",
  },
  { odpowiedz: new Response(null, { status: 500 }), tekst: "Coś poszło nie tak.", zostaje: "tajne haslo" },
  { odpowiedz: new TypeError("Failed to fetch"), tekst: "Brak połączenia z serwerem.", zostaje: "tajne haslo" },
])("po nieudanym logowaniu mówi: $tekst", async ({ odpowiedz, tekst, zostaje }) => {
  if (odpowiedz instanceof Response) fetchMock.mockResolvedValue(odpowiedz);
  else fetchMock.mockRejectedValue(odpowiedz);
  pokaz("wygasla");

  await wyslij();

  expect((await screen.findByRole("alert")).textContent).toContain(tekst);
  expect(screen.queryByRole("status")).toBeNull();
  expect(nick().value.trim()).toBe("ola");
  expect(haslo().value).toBe(zostaje);
  expect(JSON.parse(fetchMock.mock.lastCall![1].body)).toEqual({ nick: "ola", haslo: "tajne haslo" });
});

it("przełącznik odsłania i zasłania hasło, nie gubiąc treści ani nie wysyłając formularza", async () => {
  pokaz();
  const osoba = userEvent.setup();
  await osoba.type(haslo(), "tajne haslo");

  await osoba.click(screen.getByRole("button", { name: "Pokaż hasło" }));
  expect([haslo().type, haslo().value]).toEqual(["text", "tajne haslo"]);

  await osoba.click(screen.getByRole("button", { name: "Ukryj hasło" }));
  expect([haslo().type, haslo().value]).toEqual(["password", "tajne haslo"]);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});

it("bez funkcji powrotu nie ma przycisku „Nie mam konta”", () => {
  pokaz();

  expect(screen.queryByRole("button", { name: "Nie mam konta" })).toBeNull();
});

it("w czasie czekania blokuje przyciski i pola", async () => {
  let odpowiedz: (tresc: Response) => void;
  fetchMock.mockReturnValue(new Promise<Response>((gotowe) => (odpowiedz = gotowe)));
  pokaz("brak", "/zaproszenie", () => {});
  const nieMamKonta = screen.getByRole<HTMLButtonElement>("button", { name: "Nie mam konta" });

  await wyslij();

  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Logowanie…" }).disabled).toBe(true);
  expect(nieMamKonta.disabled).toBe(true);
  expect([nick().readOnly, haslo().readOnly]).toEqual([true, true]);
  await act(async () => odpowiedz(new Response(null, { status: 500 })));
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Zaloguj się" }).disabled).toBe(false);
  expect(nieMamKonta.disabled).toBe(false);
});

describe("z niewysłanymi zmianami", () => {
  const nadawca = { nick: "ola", maNiewyslane: () => true };
  beforeEach(() => dodajNadawce(nadawca));
  afterEach(() => act(() => usunNadawce(nadawca)));

  it.each([
    { sesja: "wygasla", poczatek: "Sesja wygasła. Masz niewysłane zmiany." },
    { sesja: "wylogowana", poczatek: "Wylogowano. Masz niewysłane zmiany." },
    { sesja: "brak", poczatek: "Masz niewysłane zmiany." },
  ] as const)("przy sesji $sesja mówi, co się z nimi stanie, i czeka na hasło autora", ({ sesja, poczatek }) => {
    pokaz(sesja, "/tablica/abc");

    expect(screen.getByRole("status").textContent).toBe(
      `${poczatek}Zaloguj się jako ola, a wyślą się same. ` +
        "Przepadną, gdy zaloguje się ktoś inny albo zamkniesz lub odświeżysz tę kartę.",
    );
    expect(nick().value).toBe("ola");
    expect(document.activeElement).toBe(haslo());
  });

  it("ramka zostaje podczas logowania i nad błędem", async () => {
    let odpowiedz: (tresc: Response) => void;
    fetchMock.mockReturnValue(new Promise<Response>((gotowe) => (odpowiedz = gotowe)));
    pokaz("wygasla");
    const ramka = screen.getByRole("status");

    await userEvent.type(haslo(), "zle haslo{Enter}");
    expect(screen.getByRole("button", { name: "Logowanie…" })).toBeDefined();
    expect(screen.getByRole("status")).toBe(ramka);

    await act(async () => odpowiedz(new Response(null, { status: 401 })));
    expect(ramka.nextElementSibling).toBe(screen.getByRole("alert"));
    expect(document.activeElement).toBe(haslo());
  });

  it("gdy wyślą się przy otwartym ekranie, znika ramka, a nick zostaje", () => {
    pokaz();

    act(() => usunNadawce(nadawca));

    expect(screen.queryByRole("status")).toBeNull();
    expect(nick().value).toBe("ola");
  });
});
