/** Testy paska narzędzi: który Escape zamyka panel rysowania. */
import { fireEvent, render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PasekNarzedzi } from "./PasekNarzedzi";
import { STYLE_POCZATKOWE } from "./wygladKresek";

it("Escape zamyka panel rysowania, ale nie ten z okna dialogowego", () => {
  const pokazPanel = vi.fn();
  const { getByText } = render(
    <>
      <PasekNarzedzi
        wybrane="rysowanie"
        wybierz={vi.fn()}
        rysowanie={{ wybrane: "olowek", wybierz: vi.fn(), styl: STYLE_POCZATKOWE.olowek, zmienStyl: vi.fn() }}
        panelOtwarty
        pokazPanel={pokazPanel}
        dodajObrazy={vi.fn()}
        obrazRef={{ current: null }}
      />
      <dialog open>okno</dialog>
    </>,
  );

  fireEvent.keyDown(getByText("okno"), { key: "Escape" });
  expect(pokazPanel).not.toHaveBeenCalled();

  fireEvent.keyDown(document.body, { key: "Escape" });
  expect(pokazPanel).toHaveBeenCalledWith(false);
});
