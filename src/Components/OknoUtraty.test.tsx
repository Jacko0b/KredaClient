/** Testy okna o przepadłych zmianach: treść zależna od powodu i zamknięcie, po którym nie wraca. */
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it } from "vitest";
import { zapomnijUtrate, zglosUtrate } from "../polaczenie/niewyslane";
import { OknoUtraty } from "./OknoUtraty";

beforeEach(() => {
  // jsdom nie umie otwierać i zamykać okien.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.dispatchEvent(new Event("close"));
  };
});
afterEach(() => act(zapomnijUtrate));

it.each([
  { powod: "osoba", tresc: "Należały do konta ola, a teraz zalogowane jest inne. Nie da się ich odzyskać." },
  {
    powod: "tablica",
    tresc: "Zalogowane konto nie ma dostępu do tablicy, na której powstały. Nie da się ich odzyskać.",
  },
  { powod: "serwer", tresc: "Serwer ich nie przyjął. Nie da się ich odzyskać." },
] as const)("powód $powod: $tresc", ({ powod, tresc }) => {
  render(<OknoUtraty />);
  expect(screen.queryByRole("alertdialog")).toBeNull();

  act(() => zglosUtrate({ nick: "ola", powod }));

  screen.getByRole("alertdialog", { name: "Ostatnie zmiany nie zostały zapisane" });
  expect(screen.getByRole("alertdialog").querySelector("p")!.textContent).toBe(tresc);
});

it("druga utrata nie zmienia otwartego okna, a „Rozumiem” zamyka je na dobre", async () => {
  render(<OknoUtraty />);
  act(() => zglosUtrate({ nick: "ola", powod: "serwer" }));
  act(() => zglosUtrate({ nick: "ola", powod: "osoba" }));
  expect(screen.getByRole("alertdialog").textContent).toContain("Serwer ich nie przyjął.");

  await userEvent.click(screen.getByRole("button", { name: "Rozumiem" }));

  expect(screen.queryByRole("alertdialog")).toBeNull();
});
