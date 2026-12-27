/** Testy skrótów: które klawisze cofają i ponawiają, a kiedy należą do pola, okna albo przeglądarki. */
import { afterEach, expect, it, vi } from "vitest";
import { sluchajSkrotow } from "./skroty";

const skroty = { cofnij: vi.fn(), ponow: vi.fn(), odznacz: vi.fn() };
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
    expect(nacisnij({ key: "Escape" }, html)).toEqual({ zrobione: [], zatrzymane: false });
  },
);
