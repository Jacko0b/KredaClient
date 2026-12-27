/** Testy atrybutu, z którego bierze się kursor, ile razy płótno szuka elementu i co robi z palcem oraz z klawiszem Shift. */
import { expect, it, vi } from "vitest";
import { przygotuj, STYL, udawajPrzegladarke } from "./plotno.atrapa";
import { kreskaZPunktow } from "./rodzaje/kreska";

udawajPrzegladarke();

/** Płótno z kropką w punkcie (10, 20) ekranu i zaznaczaniem. Zaplanowane klatki czekają, aż test je wykona. */
function zKropka() {
  const klatki: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (klatka: FrameRequestCallback) => klatki.push(klatka));
  const tablica = przygotuj();
  tablica.dodajKropke("kropka", 100, 200);
  tablica.plotno.wybierz("zaznaczanie", STYL);
  const nastepnaKlatka = () => klatki.splice(0).forEach((klatka) => klatka(0));
  const moznaZlapac = () => tablica.kontener.dataset.moznaZlapac;
  nastepnaKlatka();
  return { ...tablica, nastepnaKlatka, moznaZlapac };
}

it("kilka ruchów myszy przed klatką to jedno szukanie elementu, w ostatnim miejscu", () => {
  const { elementy, wskaznik, nastepnaKlatka, moznaZlapac } = zKropka();
  const trafione = vi.spyOn(elementy, "trafione");

  wskaznik("pointermove", 300, 300);
  wskaznik("pointermove", 200, 200);
  wskaznik("pointermove", 10, 20);
  expect(trafione).not.toHaveBeenCalled();
  nastepnaKlatka();

  expect(trafione).toHaveBeenCalledTimes(1);
  expect(moznaZlapac()).toBe("element");
});

it("w trakcie przesuwania nie szuka elementu i pamięta, że go złapał", () => {
  const { elementy, wskaznik, nastepnaKlatka, moznaZlapac } = zKropka();

  wskaznik("pointerdown", 10, 20);
  const trafione = vi.spyOn(elementy, "trafione");
  wskaznik("pointermove", 300, 300);
  nastepnaKlatka();

  expect(trafione).not.toHaveBeenCalled();
  expect(moznaZlapac()).toBe("element");
});

it("dotknięcie palcem kasuje stan po myszy i samo go nie ustawia", () => {
  const { wskaznik, nastepnaKlatka, moznaZlapac } = zKropka();
  wskaznik("pointermove", 10, 20);
  nastepnaKlatka();
  expect(moznaZlapac()).toBe("element");

  wskaznik("pointerdown", 10, 20, 2, "touch");
  expect(moznaZlapac()).toBeUndefined();
  wskaznik("pointerup", 10, 20, 2, "touch");
  nastepnaKlatka();
  expect(moznaZlapac()).toBeUndefined();
});

it("Shift wciśnięty nad nieruchomą myszą od razu zmienia proporcje, a puszczony je oddaje", () => {
  const { elementy, plotno, wykonaj, wskaznik } = zKropka();
  // Łamana od (10, 60) do (110, 160) px. Prawy dolny uchwyt stoi 7 px od obrysu.
  const lamana = kreskaZPunktow("lamana", STYL, [{ x: 100, y: 600 }, { x: 1100, y: 1600 }]);
  elementy.wykonaj({ id: "lista", zmiany: [{ operacja: "dodaj", element: lamana }] });
  wskaznik("pointerdown", 60, 110);
  wskaznik("pointerup", 60, 110);
  const klawisz = (typ: string, shiftKey: boolean) => window.dispatchEvent(new KeyboardEvent(typ, { key: "Shift", shiftKey }));
  const przeciagnij = (...klawisze: [string, boolean][]) => {
    wskaznik("pointerdown", 118, 168);
    wskaznik("pointermove", 168, 168);
    klawisze.forEach((k) => klawisz(...k));
    wskaznik("pointerup", 168, 168);
    return wykonaj.mock.lastCall![0][0][0].element.przesuniecia;
  };

  expect(przeciagnij()).toEqual([[1500, 1000]]);
  expect(przeciagnij(["keydown", true])).toEqual([[1250, 1250]]);
  expect(przeciagnij(["keydown", true], ["keyup", false])).toEqual([[1500, 1000]]);
  plotno.usun();
});
