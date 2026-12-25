/** Testy paska narzędzi: który Escape zamyka kolory ołówka. */
import { fireEvent, render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { KOLORY } from "./kolory";
import { PasekNarzedzi } from "./PasekNarzedzi";

it("Escape zamyka kolory, ale nie ten z okna dialogowego", () => {
  const pokazKolory = vi.fn();
  const { getByText } = render(
    <>
      <PasekNarzedzi
        wybrane="olowek"
        wybierzNarzedzie={vi.fn()}
        wybranyStyl={KOLORY[0].styl}
        wybierzStyl={vi.fn()}
        koloryOtwarte
        pokazKolory={pokazKolory}
      />
      <dialog open>okno</dialog>
    </>,
  );

  fireEvent.keyDown(getByText("okno"), { key: "Escape" });
  expect(pokazKolory).not.toHaveBeenCalled();

  fireEvent.keyDown(document.body, { key: "Escape" });
  expect(pokazKolory).toHaveBeenCalledWith(false);
});
