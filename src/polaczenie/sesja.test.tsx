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
  vi.restoreAllMocks();
  localStorage.clear();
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

/** Sesja trwa, a kończy ją coś, o czym ta karta dowiaduje się z następnej odpowiedzi 401. */
async function powodKonca(przedtem: () => unknown) {
  const { result } = renderHook(() => modul.useSesja());
  odpowiedzi(200);
  await act(zapytaj);
  await act(async () => void (await przedtem()));
  odpowiedzi(401);
  await act(zapytaj);
  return result.current;
}

const wylogujZOdpowiedzia = (status: number) => () => {
  odpowiedzi(status);
  return modul.wyloguj().catch(() => {});
};

it("znacznik wylogowania jest zapisany, zanim żądanie wyjdzie do serwera", async () => {
  let przyWysylaniu: string | null = null;
  fetchMock.mockImplementationOnce(async () => {
    przyWysylaniu = localStorage.getItem("kreda.wylogowano");
    return new Response(null, { status: 204 });
  });

  await act(modul.wyloguj);

  expect(przyWysylaniu).not.toBeNull();
});

it("401 po wylogowaniu w innej karcie to nie wygaśnięcie", async () => {
  expect(await powodKonca(() => localStorage.setItem("kreda.wylogowano", "tak"))).toBe("wylogowana");
});

it.each([
  { po: "nieudanym wylogowaniu", przedtem: () => wylogujZOdpowiedzia(500)() },
  {
    po: "ponownym zalogowaniu",
    przedtem: async () => {
      await wylogujZOdpowiedzia(204)();
      odpowiedzi(204);
      await modul.zaloguj("ola", "dobre");
    },
  },
])("po $po następne 401 to znów wygaśnięcie", async ({ przedtem }) => {
  expect(await powodKonca(przedtem)).toBe("wygasla");
});

it("wyłączona pamięć przeglądarki nie przeszkadza w logowaniu i wylogowaniu", async () => {
  for (const metoda of ["getItem", "setItem", "removeItem"] as const) {
    vi.spyOn(Storage.prototype, metoda).mockImplementation(() => {
      throw new DOMException("SecurityError");
    });
  }
  const { result } = renderHook(() => modul.useSesja());
  odpowiedzi(204, 204, 204, 401);

  await act(() => modul.zaloguj("ola", "dobre"));
  await act(modul.wyloguj);
  expect(result.current).toBe("brak");
  await act(() => modul.zaloguj("ola", "dobre"));
  await act(zapytaj);
  expect(result.current).toBe("wygasla");
});
