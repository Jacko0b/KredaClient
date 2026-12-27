/**
 * Testy panelu „Osoby”: przechodzenie do widoku osoby i podążanie za nim, stan połączenia
 * w każdym etapie oraz usuwanie osoby, które się nie udało.
 */
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { STAN_POCZATKOWY, type StanRozmowy } from "../polaczenie/rozmowa";
import { PanelOsob } from "./PanelOsob";

const OSOBY = [
  { konto: 1, nick: "ola", kolor: 0, znanyWidok: true },
  { konto: 2, nick: "kuba", kolor: 1, znanyWidok: false },
];
const POLACZONO: StanRozmowy = { ...STAN_POCZATKOWY, etap: "polaczono", osoby: OSOBY };
const fetchMock = vi.fn();
const przejdzDoOsoby = vi.fn();
const podazajZa = vi.fn();

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal("fetch", fetchMock);
  Element.prototype.scrollIntoView = () => {}; // jsdom nie umie przewijać
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

function panel(stan: StanRozmowy, polaczPonownie = vi.fn()) {
  return (
    <PanelOsob
      tablica="abc"
      wlasciciel
      stan={stan}
      przejdzDoOsoby={przejdzDoOsoby}
      podazajZa={podazajZa}
      polaczPonownie={polaczPonownie}
    />
  );
}

it.each([
  ["w małym oknie po przejściu zwija listę i przenosi fokus na nagłówek", false, true, "false"],
  ["w małym oknie bez przejścia zostawia listę", false, false, "true"],
  ["w dużym oknie po przejściu zostawia listę i fokus", true, true, "true"],
])("%s", async (_, duzeOkno, przeszedl, rozwinieta) => {
  przejdzDoOsoby.mockReturnValue(przeszedl);
  render(panel({ ...POLACZONO, osoby: OSOBY.map((osoba) => ({ ...osoba, znanyWidok: true })) }));
  const naglowek = screen.getByRole("button", { name: /^Osoby/ });
  const przejscie = screen.getByRole("button", { name: "Przejdź do widoku: kuba" });
  // Okno zmienia się po otwarciu (np. obrócony telefon): liczy się rozmiar w chwili kliknięcia.
  vi.stubGlobal("matchMedia", () => ({ matches: duzeOkno }));

  await userEvent.click(przejscie);

  expect(naglowek.getAttribute("aria-expanded")).toBe(rozwinieta);
  expect(document.activeElement).toBe(rozwinieta === "true" ? przejscie : naglowek);
});

it("przyciskiem jest tylko inna osoba, i dopiero gdy wiadomo, na co patrzy", async () => {
  const przejscia = () => screen.queryAllByRole("button", { name: /^Przejdź do widoku/ });
  const { rerender } = render(panel(POLACZONO));
  expect(przejscia()).toEqual([]);

  rerender(panel({ ...POLACZONO, osoby: OSOBY.map((osoba) => ({ ...osoba, znanyWidok: true })) }));
  expect(przejscia().map(({ title }) => title)).toEqual(["Przejdź do widoku: kuba"]);
  await userEvent.click(przejscia()[0]);

  expect(przejdzDoOsoby).toHaveBeenCalledExactlyOnceWith(2);
});

it("oko włącza podążanie, a przy osobie, za którą idę, je kończy", async () => {
  const oczy = () => screen.queryAllByRole("button", { name: /^Podążaj za/ });
  const osoby = [...OSOBY, { konto: 3, nick: "ewa", kolor: 2, znanyWidok: true }].map((osoba) => ({ ...osoba, znanyWidok: true }));
  const { rerender } = render(panel({ ...POLACZONO, osoby: OSOBY }));
  expect(oczy(), "ani przy mnie, ani przy osobie o nieznanym widoku").toEqual([]);

  rerender(panel({ ...POLACZONO, osoby, podazaZa: 2 }));
  expect(oczy().map((oko) => [oko.title, oko.getAttribute("aria-pressed")])).toEqual([
    ["Podążaj za: kuba", "true"],
    ["Podążaj za: ewa", "false"],
  ]);
  await userEvent.click(oczy()[1]);
  await userEvent.click(oczy()[0]);

  expect(podazajZa.mock.calls).toEqual([[3], [null]]);
});

it.each([
  ["w małym oknie włączenie podążania zwija listę i przenosi fokus na nagłówek", false, null, 2, "false"],
  ["w dużym oknie włączenie podążania zostawia listę i fokus", true, null, 2, "true"],
  ["w małym oknie wyłączenie podążania zostawia listę i fokus", false, 2, null, "true"],
])("%s", async (_, duzeOkno, podazaZa, wybrany, rozwinieta) => {
  const osoby = OSOBY.map((osoba) => ({ ...osoba, znanyWidok: true }));
  render(panel({ ...POLACZONO, osoby, podazaZa }));
  const naglowek = screen.getByRole("button", { name: /^Osoby/ });
  const oko = screen.getByRole("button", { name: "Podążaj za: kuba" });
  vi.stubGlobal("matchMedia", () => ({ matches: duzeOkno }));

  await userEvent.click(oko);

  expect(podazajZa).toHaveBeenCalledExactlyOnceWith(wybrany);
  expect(naglowek.getAttribute("aria-expanded")).toBe(rozwinieta);
  expect(document.activeElement).toBe(rozwinieta === "true" ? oko : naglowek);
});

it("przy zwiniętej liście podążanie kończy karta, a fokus przechodzi na nagłówek", async () => {
  const osoby = OSOBY.map((osoba) => ({ ...osoba, znanyWidok: true }));
  render(panel({ ...POLACZONO, osoby, podazaZa: 2 }));
  const zakoncz = () => screen.queryByRole("button", { name: "Zakończ podążanie" });
  const naglowek = screen.getByRole("button", { name: "Osoby: 2" });
  expect(zakoncz()).toBeNull();

  await userEvent.click(naglowek);
  await userEvent.click(zakoncz()!);

  expect(podazajZa).toHaveBeenCalledExactlyOnceWith(null);
  expect(document.activeElement).toBe(naglowek);
});

it("czytnik ekranu słyszy o początku i końcu podążania, ale nie o końcu, gdy go nie było", () => {
  const osoby = OSOBY.map((osoba) => ({ ...osoba, znanyWidok: true }));
  const { container, rerender } = render(panel(POLACZONO));
  const ogloszenie = [...container.querySelectorAll('p[aria-live="polite"]')].at(-1)!;
  expect(ogloszenie.textContent).toBe("");

  rerender(panel({ ...POLACZONO, osoby, podazaZa: 2 }));
  expect(ogloszenie.textContent).toBe("Podążasz za: kuba");
  rerender(panel({ ...STAN_POCZATKOWY, etap: "ponawianie" }));

  expect(ogloszenie.textContent).toBe("Podążanie zakończone");
});

it.each([
  ["laczenie", "Łączę…", null],
  ["ponawianie", "Łączę ponownie…", "Rysuj dalej i nie zamykaj karty. Zmiany wyślą się po połączeniu."],
] as const)("w stanie %s mówi, co się dzieje, i nie daje przycisku połączenia", (etap, nazwa, dopisek) => {
  const { container } = render(panel({ ...STAN_POCZATKOWY, etap }));

  expect(screen.getByRole("status").textContent).toBe(nazwa);
  expect(container.querySelector(".dopisek")?.textContent ?? null).toBe(dopisek);
  expect(screen.queryByRole("button", { name: "Połącz ponownie" })).toBeNull();
});

it("o wczytywaniu mówi w obszarze, który czytnik ekranu ma od początku, a stan zostaje bez zmian", () => {
  const { rerender } = render(panel(POLACZONO));
  const obszar = screen.getByRole("status").closest(".tekst")!.querySelector('[aria-live="polite"]')!;
  expect(obszar.textContent).toBe("");

  rerender(panel({ ...POLACZONO, wczytuje: true }));

  expect(obszar.textContent).toBe("Wczytuję rysunek…");
  expect(screen.getByRole("status").textContent).toBe("Połączono");
});

it("po rozłączeniu ostrzega przed utratą zmian, daje przycisk, a o odrzuconej zmianie mówi komunikatem", async () => {
  const polaczPonownie = vi.fn();
  render(panel({ ...STAN_POCZATKOWY, etap: "rozlaczono", odrzucono: "blad" }, polaczPonownie));

  expect(
    screen.getByText("Połącz ponownie, zanim zamkniesz kartę lub wyjdziesz z tablicy, bo niewysłane zmiany przepadną."),
  ).toBeDefined();
  await userEvent.click(screen.getByRole("button", { name: "Połącz ponownie" }));

  expect(polaczPonownie).toHaveBeenCalledOnce();
  expect(screen.getByRole("alert").textContent).toContain("Nie udało się zapisać ostatniej zmiany.");
  expect(screen.queryByRole("listitem")).toBeNull();
});

it("po nieudanym usunięciu wraca pytanie z fokusem na „Usuń” i błędem, który znika po „Anuluj”", async () => {
  fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
  render(panel(POLACZONO));

  await userEvent.click(screen.getByRole("button", { name: "Usuń: kuba" }));
  await userEvent.click(screen.getByRole("button", { name: "Usuń: kuba" }));

  expect((await screen.findByRole("alert")).textContent).toContain("Nie udało się usunąć osoby.");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Usuń: kuba" }));
  await userEvent.click(screen.getByRole("button", { name: "Anuluj: kuba" }));
  expect(screen.queryByRole("alert")).toBeNull();
});

it("błąd usuwania znika razem z wierszem i nie wraca po ponownym połączeniu", async () => {
  fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
  const { rerender } = render(panel(POLACZONO));
  await userEvent.click(screen.getByRole("button", { name: "Usuń: kuba" }));
  await userEvent.click(screen.getByRole("button", { name: "Usuń: kuba" }));
  await screen.findByRole("alert");

  rerender(panel({ ...STAN_POCZATKOWY, etap: "ponawianie" }));
  expect(screen.queryByRole("alert")).toBeNull();
  rerender(panel(POLACZONO));

  expect(screen.getByText("kuba")).toBeDefined();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("nieudana odpowiedź, która przyszła po zniknięciu wiersza, nie pokazuje błędu przy nowym", async () => {
  let odmow: (powod: Error) => void = () => {};
  fetchMock.mockReturnValue(new Promise((_, reject) => { odmow = reject; }));
  const { rerender } = render(panel(POLACZONO));
  await userEvent.click(screen.getByRole("button", { name: "Usuń: kuba" }));
  await userEvent.click(screen.getByRole("button", { name: "Usuń: kuba" }));

  rerender(panel({ ...STAN_POCZATKOWY, etap: "ponawianie" }));
  rerender(panel(POLACZONO));
  await act(async () => odmow(new TypeError("Failed to fetch")));

  expect(screen.getByText("kuba")).toBeDefined();
  expect(screen.queryByRole("alert")).toBeNull();
});
