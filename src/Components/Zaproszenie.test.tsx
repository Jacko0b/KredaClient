/** Testy ekranu z linku: kto co widzi, co robi formularz po odmowie i kiedy zaproszenie uznajemy za nieważne. */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const fetchMock = vi.fn();
const status = (kod: number) => new Response(null, { status: kod });
const zalogowana = () => Response.json({ nick: "Ola", tablice: [] });

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  Element.prototype.scrollIntoView = () => {}; // jsdom nie umie przewijać
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

async function pokaz(adres = "/zaproszenie#klucz") {
  vi.resetModules(); // stan sesji żyje w module, a każdy test zaczyna jak po otwarciu strony
  const { Zaproszenie } = await import("./Zaproszenie");
  render(
    <MemoryRouter initialEntries={[adres]}>
      <Routes>
        <Route path="zaproszenie" element={<Zaproszenie />} />
        <Route path="tablica/:id" element={<p>tablica</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const kliknij = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const ostatniaTresc = () => JSON.parse(fetchMock.mock.lastCall![1].body);
const nieDziala = () => screen.findByRole("heading", { name: "To zaproszenie nie działa" });

async function wypelnij() {
  await userEvent.type(await screen.findByLabelText("Nick"), " kuba ");
  await userEvent.type(screen.getByLabelText("Hasło"), "tajne haslo");
  await kliknij("Załóż konto i dołącz");
}

it("bez klucza w adresie od razu mówi, że zaproszenie nie działa", async () => {
  await pokaz("/zaproszenie");

  expect(await nieDziala()).toBeDefined();
  expect(fetchMock).not.toHaveBeenCalled();
});

it("zalogowana osoba dołącza jednym kliknięciem", async () => {
  fetchMock.mockResolvedValueOnce(zalogowana()).mockResolvedValueOnce(Response.json("abc"));
  await pokaz();
  expect(await screen.findByText("Ola")).toBeDefined();

  await kliknij("Dołącz do tablicy");

  expect(await screen.findByText("tablica")).toBeDefined();
  expect(ostatniaTresc()).toEqual({ klucz: "klucz" });
});

it("nieudane dołączenie da się powtórzyć, a nieważne zaproszenie zastępuje ekran", async () => {
  fetchMock.mockResolvedValueOnce(zalogowana()).mockResolvedValueOnce(status(500)).mockResolvedValueOnce(status(404));
  await pokaz();
  await screen.findByText("Ola");

  await kliknij("Dołącz do tablicy");
  expect((await screen.findByRole("alert")).textContent).toContain("Coś poszło nie tak.");
  await kliknij("Dołącz do tablicy");

  expect(await nieDziala()).toBeDefined();
});

it.each([
  { pole: "nick", etykieta: "Nick" },
  { pole: "haslo", etykieta: "Hasło" },
])("po odmowie serwer wskazuje pole $pole, a wpisane dane zostają", async ({ pole, etykieta }) => {
  fetchMock
    .mockResolvedValueOnce(status(401))
    .mockResolvedValueOnce(Response.json({ pole, powod: "Popraw to." }, { status: 422 }));
  await pokaz();

  await wypelnij();

  expect((await screen.findByRole("alert")).textContent).toContain("Popraw to.");
  expect(document.activeElement).toBe(screen.getByLabelText(etykieta));
  expect(screen.getByLabelText<HTMLInputElement>("Hasło").value).toBe("tajne haslo");
  expect(ostatniaTresc()).toEqual({ nick: "kuba", haslo: "tajne haslo", klucz: "klucz" });
});

it("osoba bez sesji zakłada konto, a z nieważnym zaproszeniem widzi odmowę", async () => {
  fetchMock.mockResolvedValueOnce(status(401)).mockResolvedValueOnce(status(404));
  await pokaz();

  await wypelnij();

  expect(await nieDziala()).toBeDefined();
});

it("„Mam już konto” prowadzi przez logowanie do dołączenia", async () => {
  fetchMock.mockResolvedValueOnce(status(401)).mockResolvedValueOnce(status(204)).mockResolvedValueOnce(zalogowana());
  await pokaz();
  await screen.findByLabelText("Nick");
  await kliknij("Mam już konto");

  await userEvent.type(screen.getByLabelText("Nick"), "ola");
  await userEvent.type(screen.getByLabelText("Hasło"), "tajne haslo{Enter}");

  expect(await screen.findByRole("button", { name: "Dołącz do tablicy" })).toBeDefined();
});

it("„Nie mam konta” wraca do zakładania konta z tego samego zaproszenia", async () => {
  fetchMock.mockResolvedValueOnce(status(401)).mockResolvedValueOnce(Response.json("abc"));
  await pokaz();
  await screen.findByLabelText("Nick");
  await kliknij("Mam już konto");
  await kliknij("Nie mam konta");

  await wypelnij();

  expect(await screen.findByText("tablica")).toBeDefined();
  const body = JSON.stringify({ nick: "kuba", haslo: "tajne haslo", klucz: "klucz" });
  expect(fetchMock).toHaveBeenCalledWith("/api/konta", expect.objectContaining({ body }));
});

it.each([
  { koniec: "wygaśnięciu sesji", znacznik: null, tekst: "Sesja wygasła. Zaloguj się ponownie." },
  { koniec: "wylogowaniu w innej karcie", znacznik: "tak", tekst: "Wylogowano. Zaloguj się ponownie." },
])("po $koniec nie proponuje zakładania konta, także po „Mam już konto”", async ({ znacznik, tekst }) => {
  fetchMock
    .mockResolvedValueOnce(status(401))
    .mockResolvedValueOnce(status(204))
    .mockResolvedValueOnce(zalogowana())
    .mockResolvedValueOnce(status(401));
  await pokaz();
  await screen.findByLabelText("Nick");
  await kliknij("Mam już konto");
  await userEvent.type(screen.getByLabelText("Nick"), "ola");
  await userEvent.type(screen.getByLabelText("Hasło"), "tajne haslo{Enter}");
  await screen.findByText("Ola");
  if (znacznik) localStorage.setItem("kreda.wylogowano", znacznik); // tak zostawia go druga karta

  await kliknij("Dołącz do tablicy");

  expect(await screen.findByText(tekst)).toBeDefined();
  expect(screen.queryByRole("button", { name: "Nie mam konta" })).toBeNull();
});
