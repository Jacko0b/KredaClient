/** Testy skrótów: które klawisze co robią, a kiedy należą do pola, okna albo przeglądarki. */
import { afterEach, expect, it, vi } from "vitest";
import { sluchajSkrotow } from "./skroty";

const skroty = {
  cofnij: vi.fn(), ponow: vi.fn(), odznacz: vi.fn(),
  usunZaznaczone: vi.fn(), kopiuj: vi.fn(), wklej: vi.fn(), powiel: vi.fn(), naWierzch: vi.fn(), podSpod: vi.fn(),
  zaznaczWidoczne: vi.fn(),
};
sluchajSkrotow(skroty, new AbortController().signal);

afterEach(() => {
  document.body.replaceChildren();
  vi.clearAllMocks();
});

/** Zwraca, co zrobił skrót i czy zatrzymał działanie przeglądarki. */
function nacisnij(opis: KeyboardEventInit, html = "<button></button>") {
  document.body.innerHTML = html;
  const zdarzenie = new KeyboardEvent("keydown", { ...opis, bubbles: true, cancelable: true });
  document.body.firstElementChild!.dispatchEvent(zdarzenie);
  const zrobione = Object.entries(skroty).flatMap(([nazwa, skrot]) => skrot.mock.calls.map(() => nazwa));
  return { zrobione, zatrzymane: zdarzenie.defaultPrevented };
}

it.each([
  ["cofnij", { key: "z", ctrlKey: true }],
  ["cofnij", { key: "Z", ctrlKey: true }], // Caps Lock
  ["cofnij", { key: "z", metaKey: true }],
  ["ponow", { key: "y", ctrlKey: true }],
  ["ponow", { key: "Z", ctrlKey: true, shiftKey: true }],
  ["ponow", { key: "Z", metaKey: true, shiftKey: true }],
])("%s: %o", (co, opis) => {
  expect(nacisnij(opis)).toEqual({ zrobione: [co], zatrzymane: true });
});

it.each([
  ["usunZaznaczone", { key: "Delete" }, false],
  ["usunZaznaczone", { key: "Backspace" }, false],
  ["kopiuj", { key: "c", ctrlKey: true }, false],
  ["wklej", { key: "V", metaKey: true }, false], // Caps Lock
  ["powiel", { key: "d", ctrlKey: true }, true],
  ["naWierzch", { key: "]", ctrlKey: true }, true],
  ["podSpod", { key: "[", metaKey: true }, true],
  ["zaznaczWidoczne", { key: "a", metaKey: true }, true],
])("%s: %o", (co, opis, zatrzymane) => {
  expect(nacisnij(opis)).toEqual({ zrobione: [co], zatrzymane });
});

it.each([
  [{ key: "v", ctrlKey: true, repeat: true }, false],
  [{ key: "d", ctrlKey: true, repeat: true }, true],
  [{ key: "]", ctrlKey: true, repeat: true }, true],
  [{ key: "[", ctrlKey: true, repeat: true }, true],
])("przytrzymane %o nie powtarza działania", (opis, zatrzymane) => {
  expect(nacisnij(opis)).toEqual({ zrobione: [], zatrzymane });
});

it.each([
  { key: "C", ctrlKey: true, shiftKey: true },
  { key: "a", ctrlKey: true, altKey: true },
  { key: "d" },
  { key: "]" },
  { key: "[", ctrlKey: true, altKey: true },
  { key: "Delete", shiftKey: true },
  { key: "Backspace", ctrlKey: true },
  { key: "z" },
  { key: "z", ctrlKey: true, altKey: true }, // AltGr+Z to „ż”
  { key: "y", metaKey: true },
  { key: "x", ctrlKey: true },
])("nic: %o", (opis) => {
  expect(nacisnij(opis)).toEqual({ zrobione: [], zatrzymane: false });
});

it("Escape odznacza, ale nadal działa też w przeglądarce", () => {
  expect(nacisnij({ key: "Escape" })).toEqual({ zrobione: ["odznacz"], zatrzymane: false });
});

it.each(["<input>", "<textarea></textarea>", "<div contenteditable></div>", "<p></p><dialog open></dialog>"])(
  "przy %s skrót należy do przeglądarki",
  (html) => {
    expect(nacisnij({ key: "z", ctrlKey: true }, html)).toEqual({ zrobione: [], zatrzymane: false });
    for (const opis of [{ key: "Escape" }, { key: "Delete" }, { key: "a", ctrlKey: true }, { key: "d", ctrlKey: true }]) {
      expect(nacisnij(opis, html)).toEqual({ zrobione: [], zatrzymane: false });
    }
  },
);
