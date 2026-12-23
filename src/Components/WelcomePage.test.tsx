/** Testy strony powitalnej: odrzucanie pustego loginu, tworzenie tablicy i powrót na wskazaną tablicę. */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UserProvider } from "../UserContext";
import WelcomePage from "./WelcomePage";

function Address() {
  const { pathname, search } = useLocation();
  return <p data-testid="address">{pathname + search}</p>;
}

function renderPage(address = "/") {
  const router = createMemoryRouter(
    [
      { path: "/", element: <WelcomePage /> },
      { path: "/whiteboards/:whiteboardId", element: <Address /> },
    ],
    { initialEntries: [address] },
  );
  render(
    <UserProvider>
      <RouterProvider router={router} />
    </UserProvider>,
  );
}

async function submit(login: string) {
  const user = userEvent.setup();
  if (login) await user.type(screen.getByPlaceholderText("Wprowadź login"), login);
  await user.click(screen.getByRole("button", { name: "Potwierdź" }));
}

const fetchMock = vi.fn();
const alertMock = vi.fn();

beforeEach(() => {
  fetchMock.mockResolvedValue(new Response(JSON.stringify("abc")));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("alert", alertMock);
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("strona powitalna", () => {
  it.each(["", "   "])("odrzuca pusty login %j", async (login) => {
    renderPage();

    await submit(login);

    expect(alertMock).toHaveBeenCalledWith("Proszę podać login.");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(localStorage.getItem("username")).toBeNull();
  });

  it("po podaniu loginu tworzy tablicę i przechodzi na nią", async () => {
    renderPage();

    await submit("  Ala ");

    expect(await screen.findByTestId("address")).toHaveProperty("textContent", "/whiteboards/abc?username=Ala");
    expect(fetchMock).toHaveBeenCalledWith("/api/tablice", { method: "POST" });
    expect(localStorage.getItem("username")).toBe("Ala");
  });

  it("po odmowie serwera mówi, co się nie udało, i zostaje na miejscu", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValue(new Response("Błąd serwera", { status: 500 }));
    renderPage();

    await submit("Ala");

    await vi.waitFor(() => expect(alertMock).toHaveBeenCalledWith("Nie udało się utworzyć tablicy"));
    expect(screen.queryByTestId("address")).toBeNull();
  });

  it("wraca na wskazaną tablicę bez tworzenia nowej", async () => {
    renderPage("/?returnId=xyz");

    await submit("Ala");

    expect(await screen.findByTestId("address")).toHaveProperty("textContent", "/whiteboards/xyz?username=Ala");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
