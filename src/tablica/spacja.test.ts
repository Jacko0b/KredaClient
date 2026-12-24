/** Testy spacji: włącza przesuwanie poza polem do pisania, a w polu należy do niego. */
import { afterEach, expect, it, vi } from "vitest";
import { pilnujSpacji } from "./spacja";

const poZmianie = vi.fn();
pilnujSpacji(poZmianie, new AbortController().signal);

afterEach(() => {
  document.body.replaceChildren();
  poZmianie.mockClear();
});

function wcisnijSpacje(html: string) {
  document.body.innerHTML = html;
  document.body.firstElementChild!.dispatchEvent(new KeyboardEvent("keydown", { code: "Space", bubbles: true }));
}

it.each(["<input>", "<textarea></textarea>", "<div contenteditable></div>"])("w polu %s nie przesuwa", (pole) => {
  wcisnijSpacje(pole);
  expect(poZmianie).not.toHaveBeenCalled();
});

it("na przycisku przesuwa, a utrata fokusu okna to kończy", () => {
  wcisnijSpacje("<button></button>");
  expect(poZmianie).toHaveBeenLastCalledWith(true);
  window.dispatchEvent(new FocusEvent("blur"));
  expect(poZmianie).toHaveBeenLastCalledWith(false);
});
