/** Testy schowka: co wygrywa przy wklejaniu i kiedy schowek należy do pola albo okna. */
import { afterEach, expect, it, vi } from "vitest";
import { sluchajSchowka } from "./schowek";

const schowek = { kopiuj: vi.fn(() => true), wklejElementy: vi.fn(), wklejObrazy: vi.fn() };
sluchajSchowka(schowek, new AbortController().signal);

afterEach(() => {
  document.body.replaceChildren();
  vi.clearAllMocks();
});

const OBRAZ = new File([], "obraz.png", { type: "image/png" });

function zglos(typ: "copy" | "paste", pliki: File[] = [], html = "<button></button>") {
  document.body.innerHTML = html;
  const setData = vi.fn();
  const zdarzenie = Object.assign(new Event(typ, { bubbles: true, cancelable: true }), { clipboardData: { files: pliki, setData } });
  document.body.firstElementChild!.dispatchEvent(zdarzenie);
  return { setData, zatrzymane: zdarzenie.defaultPrevented };
}

it("skopiowane elementy zastępują znacznikiem to, co było w schowku systemu", () => {
  expect(zglos("copy")).toMatchObject({ zatrzymane: true });
  expect(zglos("copy").setData).toHaveBeenCalledExactlyOnceWith("application/x-kreda", expect.any(String));
});

it("puste zaznaczenie nie rusza schowka systemu", () => {
  schowek.kopiuj.mockReturnValueOnce(false);
  const { setData, zatrzymane } = zglos("copy");
  expect(setData).not.toHaveBeenCalled();
  expect(zatrzymane).toBe(false);
});

it("wkleja obrazy, a gdy ich nie ma, elementy", () => {
  zglos("paste", [new File([], "a.pdf", { type: "application/pdf" }), OBRAZ]);
  expect(schowek.wklejObrazy).toHaveBeenCalledExactlyOnceWith([OBRAZ]);
  expect(schowek.wklejElementy).not.toHaveBeenCalled();

  zglos("paste", [new File([], "a.pdf", { type: "application/pdf" })]);
  expect(schowek.wklejElementy).toHaveBeenCalledOnce();
});

it.each(["<input>", "<p></p><dialog open></dialog>"])("przy %s schowek należy do przeglądarki", (html) => {
  expect(zglos("copy", [], html).zatrzymane).toBe(false);
  expect(zglos("paste", [OBRAZ], html).zatrzymane).toBe(false);
  for (const dzialanie of Object.values(schowek)) expect(dzialanie).not.toHaveBeenCalled();
});

it("zatrzymuje tylko powtórzone Ctrl+V", () => {
  const nacisnij = (opis: KeyboardEventInit) => !window.dispatchEvent(new KeyboardEvent("keydown", { ...opis, cancelable: true }));
  expect(nacisnij({ key: "v", ctrlKey: true })).toBe(false);
  expect(nacisnij({ key: "V", metaKey: true, repeat: true })).toBe(true);
  expect(nacisnij({ key: "v", repeat: true })).toBe(false);
});
