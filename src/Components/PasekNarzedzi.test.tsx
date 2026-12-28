/** Testy paska narzędzi: który Escape zamyka panel i co robi z nim naciśnięcie przycisku. */
import { fireEvent, render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PasekNarzedzi } from "./PasekNarzedzi";
import { STYLE_POCZATKOWE } from "./wygladKresek";

const PANELE = {
  rysowanie: { wybrane: "olowek", wybierz: vi.fn(), styl: STYLE_POCZATKOWE.olowek, zmienStyl: vi.fn() },
  ksztalty: { wybrane: "kolo", wybierz: vi.fn(), styl: STYLE_POCZATKOWE.ksztalty, zmienStyl: vi.fn() },
} as const;

it("Escape zamyka panel rysowania, ale nie ten z okna dialogowego", () => {
  const pokazPanel = vi.fn();
  const { getByText } = render(
    <>
      <PasekNarzedzi
        wybrane="rysowanie"
        wybierz={vi.fn()}
        wybranyRef={{ current: document.createElement("button") }}
        panele={PANELE}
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

it("przy otwartym panelu jego przycisk go zamyka, a przycisk z innym panelem od razu go zamienia", () => {
  const pokazPanel = vi.fn();
  const { getByRole } = render(
    <PasekNarzedzi
      wybrane="rysowanie"
      wybierz={vi.fn()}
      wybranyRef={{ current: document.createElement("button") }}
      panele={PANELE}
      panelOtwarty
      pokazPanel={pokazPanel}
      dodajObrazy={vi.fn()}
      obrazRef={{ current: null }}
    />,
  );

  for (const [nazwa, otwarty] of [["Rysowanie", false], ["Kształty", true], ["Gumka", false]] as const) {
    fireEvent.click(getByRole("button", { name: nazwa }));
    expect(pokazPanel, nazwa).toHaveBeenLastCalledWith(otwarty);
  }
});
