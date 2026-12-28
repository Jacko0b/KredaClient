/** Test sprzątania otwartej tablicy: wyjście z niej nie może zmienić widoku, do którego osoba wróci. */
import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AtrapaGniazda } from "../polaczenie/rozmowa.atrapa";
import { STYL, udawajPrzegladarke } from "../tablica/plotno.atrapa";
import { useTablica, type OpcjeTablicy } from "./useTablica";

udawajPrzegladarke();

const OPCJE: OpcjeTablicy = {
  id: "abc",
  nick: "ola",
  poKoncu: vi.fn(),
  poNazwie: vi.fn(),
  poZaznaczeniu: vi.fn(),
  narzedzie: "olowek",
  styl: STYL,
  zamknijOtwarte: () => false,
  oddajFokus: vi.fn(),
};

function Ekran() {
  const { ekranRef, kontenerRef } = useTablica(OPCJE);
  return (
    <div ref={ekranRef}>
      <div ref={kontenerRef} />
    </div>
  );
}

it("przestaje pilnować rozmiaru płótna, zanim zniknie ono ze strony", () => {
  const naStroniePrzyKoncu: boolean[] = [];
  vi.stubGlobal("WebSocket", AtrapaGniazda);
  vi.stubGlobal("ResizeObserver", class {
    private pilnowany?: Element;
    observe(element: Element) { this.pilnowany = element; }
    disconnect() { naStroniePrzyKoncu.push(this.pilnowany!.isConnected); }
  });

  render(<Ekran />).unmount();

  expect(naStroniePrzyKoncu).toEqual([true]);
});
