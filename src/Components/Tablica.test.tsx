/** Testy wejścia na tablicę: co widać, gdy jej nie ma albo serwer nie odpowiada. */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Tablica } from "./Tablica";

const fetchMock = vi.fn();

beforeEach(() => vi.stubGlobal("fetch", fetchMock));

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

function pokaz() {
  render(
    <MemoryRouter initialEntries={["/tablica/abc"]}>
      <Routes>
        <Route path="tablica/:id" element={<Tablica />} />
      </Routes>
    </MemoryRouter>,
  );
}

it.each([400, 404])("odmowa %i wygląda jak brak tablicy", async (status) => {
  fetchMock.mockResolvedValue(new Response(null, { status }));
  pokaz();

  expect(await screen.findByRole("heading", { name: "Nie ma takiej tablicy" })).toBeDefined();
  expect(screen.getByRole("link", { name: "Moje tablice" }).getAttribute("href")).toBe("/");
});

it("po błędzie serwera ponowna próba pyta jeszcze raz", async () => {
  fetchMock
    .mockRejectedValueOnce(new TypeError("Failed to fetch"))
    .mockResolvedValueOnce(new Response(null, { status: 404 }));
  pokaz();
  await screen.findByRole("heading", { name: "Nie udało się otworzyć tablicy" });

  await userEvent.click(screen.getByRole("button", { name: "Spróbuj ponownie" }));

  expect(await screen.findByRole("heading", { name: "Nie ma takiej tablicy" })).toBeDefined();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
