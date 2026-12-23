/** Testy loginu: zapis i odczyt z localStorage oraz błąd przy użyciu poza UserProvider. */
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UserProvider, useUser } from "./UserContext";

const renderUser = () => renderHook(() => useUser(), { wrapper: UserProvider });

afterEach(() => {
  localStorage.clear();
});

describe("UserContext", () => {
  it("zaczyna bez użytkownika", () => {
    const { result } = renderUser();

    expect(result.current.username).toBeNull();
  });

  it("odczytuje zapisany login", () => {
    localStorage.setItem("username", "Ala");

    const { result } = renderUser();

    expect(result.current.username).toBe("Ala");
  });

  it("zapisuje ustawiony login i usuwa go po wyczyszczeniu", () => {
    const { result } = renderUser();

    act(() => result.current.setUsername("Ola"));
    expect(result.current.username).toBe("Ola");
    expect(localStorage.getItem("username")).toBe("Ola");

    act(() => result.current.setUsername(null));
    expect(localStorage.getItem("username")).toBeNull();
  });

  it("zgłasza błąd poza UserProvider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(() => useUser())).toThrow("wewnątrz UserProvider");

    vi.restoreAllMocks();
  });
});
