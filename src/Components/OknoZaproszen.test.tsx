/** Testy okna „Zaproś”: tworzenie i kopiowanie linku, cofanie, usuwanie osoby oraz błędy. */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { OknoZaproszen } from "./OknoZaproszen";
import "./okno.atrapa";

const DLUGI_NICK = "k".repeat(30);
const serwer = { zaproszenia: [] as object[], czlonkowie: [] as object[], odmawia: false };

// Serwer w pamięci: każda zmiana wpływa na następne pobranie list, tak jak w prawdziwym.
async function odpowiedz(sciezka: string, { method, body }: RequestInit): Promise<Response> {
  if (serwer.odmawia) return new Response(null, { status: 500 });
  const lista = sciezka.includes("/zaproszenia") ? "zaproszenia" : "czlonkowie";
  if (method === "GET") return Response.json(serwer[lista]);
  if (method === "DELETE") {
    serwer[lista] = [];
    return new Response(null, { status: 204 });
  }
  const { osoby } = JSON.parse(body as string);
  serwer.zaproszenia = [{ id: 7, miejsca: osoby, wolne: osoby, wygasa: new Date().toISOString() }];
  return Response.json({ id: 7, klucz: "tajny" });
}

beforeEach(() => {
  Object.assign(serwer, { zaproszenia: [], czlonkowie: [{ id: 2, nick: DLUGI_NICK, rola: "czlonek" }], odmawia: false });
  vi.stubGlobal("fetch", vi.fn(odpowiedz));
  // jsdom nie umie przewijać.
  Element.prototype.scrollIntoView = () => {};
});

afterEach(() => vi.unstubAllGlobals());

const przycisk = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>("button", { name });
const alert = async () => (await screen.findByRole("alert")).textContent;

async function pokaz() {
  const osoba = userEvent.setup(); // podstawia też schowek
  render(<OknoZaproszen tablica="abc" poZamknieciu={() => {}} />);
  await screen.findByRole("heading", { name: /Osoby na tablicy/ });
  return osoba;
}

it("naciśnięcie tła zamyka okno, a naciśnięcie jego treści nie", async () => {
  const poZamknieciu = vi.fn();
  render(<OknoZaproszen tablica="abc" poZamknieciu={poZamknieciu} />);
  const naglowek = await screen.findByRole("heading", { name: /Osoby na tablicy/ });

  await userEvent.click(naglowek);
  expect(poZamknieciu).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("dialog", { name: "Zaproś na tablicę" }));
  expect(poZamknieciu).toHaveBeenCalledOnce();
});

it("nowy link da się skopiować, a po cofnięciu znika razem z wierszem", async () => {
  const osoba = await pokaz();
  expect(document.activeElement).toBe(screen.getByLabelText("Ile osób może wejść"));

  await osoba.selectOptions(screen.getByLabelText("Ile osób może wejść"), "3");
  await osoba.click(przycisk("Utwórz link"));
  expect(await screen.findByText("Wolne miejsca: 3 z 3")).toBeDefined();
  expect(document.activeElement).toBe(przycisk("Kopiuj zaproszenie"));
  expect(przycisk("Utwórz link").className).not.toContain("glowny");

  await osoba.click(przycisk("Kopiuj zaproszenie"));
  expect(await screen.findByRole("button", { name: "Skopiowano ✓" })).toBeDefined();
  expect(await navigator.clipboard.readText()).toBe(`${location.origin}/zaproszenie#tajny`);

  await osoba.click(przycisk(/^Cofnij/));
  expect(await screen.findByText("Nie ma czynnych zaproszeń.")).toBeDefined();
  expect(screen.queryByLabelText("Link z zaproszeniem")).toBeNull();
});

it("gdy schowek odmówi, zaznacza link", async () => {
  const osoba = await pokaz();
  await osoba.click(przycisk("Utwórz link"));
  const pole = await screen.findByLabelText<HTMLInputElement>("Link z zaproszeniem");
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("odmowa"));

  await osoba.click(przycisk("Kopiuj zaproszenie"));

  expect(await screen.findByText(/Nie udało się skopiować/)).toBeDefined();
  expect(pole.selectionEnd! - pole.selectionStart!).toBe(pole.value.length);
});

it("usunięcie osoby wymaga potwierdzenia i oddaje fokus nagłówkowi", async () => {
  const osoba = await pokaz();

  await osoba.click(przycisk(`Usuń: ${DLUGI_NICK}`));
  expect(document.activeElement).toBe(przycisk(`Anuluj: ${DLUGI_NICK}`));
  expect(serwer.czlonkowie).toHaveLength(1);
  await osoba.click(przycisk(`Usuń: ${DLUGI_NICK}`));

  const naglowek = await screen.findByRole("heading", { name: "Osoby na tablicy (0)" });
  await waitFor(() => expect(document.activeElement).toBe(naglowek));
});

it("po błędzie wiersz zostaje, a okno mówi, co się nie udało", async () => {
  const osoba = await pokaz();
  serwer.odmawia = true;

  await osoba.click(przycisk("Utwórz link"));
  expect(await alert()).toContain("Nie udało się utworzyć linku.");
  await osoba.click(przycisk(`Usuń: ${DLUGI_NICK}`));
  await osoba.click(przycisk(`Usuń: ${DLUGI_NICK}`));

  await waitFor(async () => expect(await alert()).toContain("Nie udało się usunąć osoby."));
  expect(przycisk(`Usuń: ${DLUGI_NICK}`).disabled).toBe(false);
});
