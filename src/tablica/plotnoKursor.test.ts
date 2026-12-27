/** Testy atrybutu, z którego bierze się kursor `move`: ile razy płótno szuka elementu i co robi z palcem. */
import { expect, it, vi } from "vitest";
import { przygotuj, STYL, udawajPrzegladarke } from "./plotno.atrapa";

udawajPrzegladarke();

/** Płótno z kropką w punkcie (10, 20) ekranu i zaznaczaniem. Zaplanowane klatki czekają, aż test je wykona. */
function zKropka() {
  const klatki: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (klatka: FrameRequestCallback) => klatki.push(klatka));
  const tablica = przygotuj();
  tablica.dodajKropke("kropka", 100, 200);
  tablica.plotno.wybierz("zaznaczanie", STYL);
  const nastepnaKlatka = () => klatki.splice(0).forEach((klatka) => klatka(0));
  const moznaZlapac = () => tablica.kontener.hasAttribute("data-mozna-zlapac");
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
  expect(moznaZlapac()).toBe(true);
});

it("w trakcie przesuwania nie szuka elementu i pamięta, że go złapał", () => {
  const { elementy, wskaznik, nastepnaKlatka, moznaZlapac } = zKropka();

  wskaznik("pointerdown", 10, 20);
  const trafione = vi.spyOn(elementy, "trafione");
  wskaznik("pointermove", 300, 300);
  nastepnaKlatka();

  expect(trafione).not.toHaveBeenCalled();
  expect(moznaZlapac()).toBe(true);
});

it("dotknięcie palcem kasuje stan po myszy i samo go nie ustawia", () => {
  const { wskaznik, nastepnaKlatka, moznaZlapac } = zKropka();
  wskaznik("pointermove", 10, 20);
  nastepnaKlatka();
  expect(moznaZlapac()).toBe(true);

  wskaznik("pointerdown", 10, 20, 2, "touch");
  expect(moznaZlapac()).toBe(false);
  wskaznik("pointerup", 10, 20, 2, "touch");
  nastepnaKlatka();
  expect(moznaZlapac()).toBe(false);
});
