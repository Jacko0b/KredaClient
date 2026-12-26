/** Testy listy tablic: pusta lista, wiersz, nieudane pobranie i nieudane tworzenie. */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MojeTablice } from "./MojeTablice";

const fetchMock = vi.fn();
const lista = (...tablice: object[]) => Response.json({ nick: "Ola", tablice });
const odmowa = () => new Response(null, { status: 500 });

beforeEach(() => vi.stubGlobal("fetch", fetchMock));

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const pokaz = () => render(<MojeTablice />, { wrapper: MemoryRouter });
const nowaTablica = () => screen.getByRole<HTMLButtonElement>("button", { name: "+ Nowa tablica" });

it("do czasu odpowiedzi nie pozwala tworzyć, a potem zachęca do pierwszej tablicy", async () => {
  fetchMock.mockResolvedValue(lista());
  pokaz();
  expect(nowaTablica().disabled).toBe(true);

  await screen.findByText("Nie masz jeszcze żadnej tablicy");

  expect(nowaTablica().disabled).toBe(false);
  expect(screen.getByText("Ola")).toBeDefined();
});

it("wiersz prowadzi na tablicę i mówi, kiedy powstała i kim na niej jestem", async () => {
  // Bez "Z" to czas miejscowy, więc wynik nie zależy od strefy komputera.
  fetchMock.mockResolvedValue(lista({ id: "abc", nazwa: "Plan", rola: "czlonek", utworzono: "2026-12-23T14:05:00" }));
  pokaz();

  const wiersz = await screen.findByRole("link", { name: /Plan/ });

  expect(wiersz.getAttribute("href")).toBe("/tablica/abc");
  expect(wiersz.textContent).toContain("Utworzona 23 grudnia 2026, 14:05");
  expect(wiersz.textContent).toContain("Członek");
});

it("wiersz używanej tablicy mówi, kiedy jej używałem, zamiast kiedy powstała", async () => {
  const wpis = { id: "abc", nazwa: "Plan", rola: "czlonek", utworzono: "2026-12-23T14:05:00" };
  fetchMock.mockResolvedValue(lista({ ...wpis, uzyto: "2026-12-26T21:11:00" }));
  pokaz();

  const wiersz = await screen.findByRole("link", { name: /Plan/ });

  expect(wiersz.textContent).toContain("Używana 26 grudnia 2026, 21:11");
  expect(wiersz.textContent).not.toContain("Utworzona");
  expect(wiersz.querySelector("time")?.getAttribute("datetime")).toBe("2026-12-26T21:11:00");
});

it("po nieudanym pobraniu można spróbować ponownie", async () => {
  fetchMock.mockResolvedValueOnce(odmowa()).mockResolvedValueOnce(lista());
  pokaz();
  expect((await screen.findByRole("alert")).textContent).toContain("Nie udało się wczytać tablic.");

  await userEvent.click(screen.getByRole("button", { name: "Spróbuj ponownie" }));

  expect(await screen.findByText("Nie masz jeszcze żadnej tablicy")).toBeDefined();
  expect(screen.queryByRole("alert")).toBeNull();
});

it.each([
  { przycisk: "+ Nowa tablica", tekst: "Nie udało się utworzyć tablicy." },
  { przycisk: "Wyloguj", tekst: "Nie udało się wylogować." },
])("po nieudanym „$przycisk” lista zostaje", async ({ przycisk, tekst }) => {
  fetchMock.mockResolvedValueOnce(lista()).mockResolvedValueOnce(odmowa());
  pokaz();
  await screen.findByText("Nie masz jeszcze żadnej tablicy");

  await userEvent.click(screen.getByRole("button", { name: przycisk }));

  expect((await screen.findByRole("alert")).textContent).toContain(tekst);
  expect(screen.getByText("Nie masz jeszcze żadnej tablicy")).toBeDefined();
  expect(nowaTablica().disabled).toBe(false);
});
