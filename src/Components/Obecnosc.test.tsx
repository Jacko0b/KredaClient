/** Testy panelu „Obecność”: co mówi w każdym stanie połączenia. */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { STAN_POCZATKOWY } from "../polaczenie/rozmowa";
import { Obecnosc } from "./Obecnosc";

it("po połączeniu pokazuje osoby, a ich liczby czytnik ekranu nie ogłasza", () => {
  render(<Obecnosc stan={{ etap: "polaczono", osoby: ["kuba", "ola"], odrzucono: false, wczytuje: false }} polaczPonownie={vi.fn()} />);

  expect(screen.getAllByRole("listitem").map((e) => e.textContent)).toEqual(["kuba (Ty)", "ola"]);
  expect(screen.getByRole("status").textContent).toBe("Połączono");
  expect(screen.getByText(/osoby: 2/)).toBeDefined();
  expect(screen.queryByRole("button")).toBeNull();
});

it.each([
  ["laczenie", "Łączę…", null],
  ["ponawianie", "Łączę ponownie…", "Rysuj dalej i nie zamykaj karty. Zmiany wyślą się po połączeniu."],
] as const)("w stanie %s mówi, co się dzieje, i nie daje przycisku", (etap, nazwa, dopisek) => {
  const { container } = render(<Obecnosc stan={{ ...STAN_POCZATKOWY, etap }} polaczPonownie={vi.fn()} />);

  expect(screen.getByRole("status").textContent).toBe(nazwa);
  expect(container.querySelector(".dopisek")?.textContent ?? null).toBe(dopisek);
  expect(screen.queryByRole("button")).toBeNull();
});

it("o wczytywaniu mówi w obszarze, który czytnik ekranu ma od początku, a stan zostaje bez zmian", () => {
  const polaczono = { ...STAN_POCZATKOWY, etap: "polaczono" as const };
  const { container, rerender } = render(<Obecnosc stan={polaczono} polaczPonownie={vi.fn()} />);
  const obszar = container.querySelector('[aria-live="polite"]')!;
  expect(obszar.textContent).toBe("");

  rerender(<Obecnosc stan={{ ...polaczono, wczytuje: true }} polaczPonownie={vi.fn()} />);

  expect(obszar.textContent).toBe("Wczytuję rysunek…");
  expect(screen.getByRole("status").textContent).toBe("Połączono");
});

it("po rozłączeniu ostrzega przed utratą zmian, daje przycisk, a o odrzuconej zmianie mówi komunikatem", async () => {
  const polaczPonownie = vi.fn();
  render(<Obecnosc stan={{ ...STAN_POCZATKOWY, etap: "rozlaczono", odrzucono: true }} polaczPonownie={polaczPonownie} />);

  expect(
    screen.getByText("Połącz ponownie, zanim zamkniesz kartę lub wyjdziesz z tablicy, bo niewysłane zmiany przepadną."),
  ).toBeDefined();
  await userEvent.click(screen.getByRole("button", { name: "Połącz ponownie" }));

  expect(polaczPonownie).toHaveBeenCalledOnce();
  expect(screen.getByRole("alert").textContent).toContain("Nie udało się zapisać ostatniej zmiany.");
  expect(screen.queryByRole("list")).toBeNull();
});
