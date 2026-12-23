/** Testy stanu sesji: co o niej mówi każda odpowiedź serwera. */
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const fetchMock = vi.fn();
let modul: typeof import("./sesja");

beforeEach(async () => {
  vi.stubGlobal("fetch", fetchMock);
  vi.resetModules(); // stan sesji żyje w module, a każdy test zaczyna jak po otwarciu strony
  modul = await import("./sesja");
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const odpowiedzi = (...statusy: number[]) =>
  statusy.forEach((status) => fetchMock.mockResolvedValueOnce(new Response(null, { status })));

const zapytaj = () => modul.zapytajJakoOsoba("GET", "/api/tablice").catch(() => {});

it.each([
  { statusy: [200], chce: "trwa" },
  { statusy: [401], chce: "brak" },
  { statusy: [401, 401], chce: "brak" },
  { statusy: [200, 401, 401], chce: "wygasla" },
  { statusy: [500, 404], chce: "nieznana" },
  { statusy: [200, 500], chce: "trwa" },
])("po odpowiedziach $statusy sesja to $chce", async ({ statusy, chce }) => {
  const { result } = renderHook(() => modul.useSesja());
  odpowiedzi(...statusy);

  for (let i = 0; i < statusy.length; i++) await act(zapytaj);

  expect(result.current).toBe(chce);
});

it("złe hasło nie zmienia stanu sesji, a dobre ją zaczyna", async () => {
  const { result } = renderHook(() => modul.useSesja());
  odpowiedzi(401, 401, 204);
  await act(zapytaj);

  await act(() => expect(modul.zaloguj("ola", "zle")).rejects.toThrow("401"));
  expect(result.current).toBe("brak");
  await act(() => modul.zaloguj("ola", "dobre"));
  expect(result.current).toBe("trwa");
});

it("wylogowanie kończy sesję dopiero po zgodzie serwera i nie wygląda jak wygaśnięcie", async () => {
  const { result } = renderHook(() => modul.useSesja());
  odpowiedzi(200, 500, 204, 401);
  await act(zapytaj);

  await act(() => expect(modul.wyloguj()).rejects.toThrow("500"));
  expect(result.current).toBe("trwa");
  await act(modul.wyloguj);
  await act(zapytaj);
  expect(result.current).toBe("brak");
});
