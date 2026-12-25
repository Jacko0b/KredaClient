/** Testy panelu „Obecność”: co mówi w każdym stanie połączenia. */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { STAN_POCZATKOWY } from "../polaczenie/rozmowa";
import { Obecnosc } from "./Obecnosc";

it("po połączeniu pokazuje osoby, a ich liczby czytnik ekranu nie ogłasza", () => {
  render(<Obecnosc stan={{ etap: "polaczono", osoby: ["kuba", "ola"], odrzucono: false }} polaczPonownie={vi.fn()} />);

  expect(screen.getAllByRole("listitem").map((e) => e.textContent)).toEqual(["kuba (Ty)", "ola"]);
  expect(screen.getByRole("status").textContent).toBe("Połączono");
  expect(screen.getByText(/osoby: 2/)).toBeDefined();
  expect(screen.queryByRole("button")).toBeNull();
});

it("po rozłączeniu daje przycisk, a o odrzuconej zmianie mówi komunikatem", async () => {
  const polaczPonownie = vi.fn();
  render(<Obecnosc stan={{ ...STAN_POCZATKOWY, etap: "rozlaczono", odrzucono: true }} polaczPonownie={polaczPonownie} />);

  await userEvent.click(screen.getByRole("button", { name: "Połącz ponownie" }));

  expect(polaczPonownie).toHaveBeenCalledOnce();
  expect(screen.getByRole("alert").textContent).toContain("Nie udało się zapisać ostatniej zmiany.");
  expect(screen.queryByRole("list")).toBeNull();
});
