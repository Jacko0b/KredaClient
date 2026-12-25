/** Testy historii na prawdziwych elementach: kolejność cofania, ponawianie i działania z wielu list. */
import { beforeEach, expect, it, vi } from "vitest";
import { MAKS_ROZMIAR } from "../polaczenie/protokol";
import { Elementy, type MojaZmiana } from "./elementy";
import { Historia } from "./historia";
import { NAJWIECEJ_ELEMENTOW } from "./narzedzia/gumka";
import { kreska, kreskaZPunktow } from "./rodzaje/kreska";

const WSZEDZIE = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 };
const kropka = (id: string) => kreskaZPunktow(id, { kolor: "#000000", grubosc: 20, krycie: 100 }, [{ x: 0, y: 0 }]);
const dodanie = (id: string): MojaZmiana => ({ operacja: "dodaj", element: kropka(id) });
const usuniecie = (id: string): MojaZmiana => ({ operacja: "usun", id });

let elementy: Elementy;
let historia: Historia;
let wyslane: MojaZmiana[][];
const poZmianie = vi.fn();
beforeEach(() => {
  elementy = new Elementy();
  wyslane = [];
  poZmianie.mockClear();
  historia = new Historia(elementy, {
    wykonaj(zmiany) {
      elementy.wykonaj({ id: crypto.randomUUID(), zmiany });
      wyslane.push(zmiany);
    },
    poZmianie,
  });
});
const widoczne = () => elementy.wObszarze(WSZEDZIE).map(({ id }) => id);

it("cofa od ostatniego działania, a ponawia w odwrotnej kolejności", () => {
  historia.wykonaj([[dodanie("a")]]);
  historia.wykonaj([[dodanie("b")]]);

  historia.cofnij();
  expect(widoczne()).toEqual(["a"]);
  historia.cofnij();
  expect(widoczne()).toEqual([]);
  expect(poZmianie).toHaveBeenLastCalledWith(false, true);

  historia.ponow();
  expect(widoczne()).toEqual(["a"]);
  expect(poZmianie).toHaveBeenLastCalledWith(true, true);
  historia.ponow();
  expect(widoczne()).toEqual(["a", "b"]);
  expect(poZmianie).toHaveBeenLastCalledWith(true, false);
});

it("następne działania nie zgłaszają ekranowi tego samego stanu przycisków", () => {
  historia.wykonaj([[dodanie("a")]]);
  historia.wykonaj([[dodanie("b")]]);

  expect(poZmianie.mock.calls).toEqual([[true, false]]);
});

it("bez historii nic nie wysyła", () => {
  historia.cofnij();
  historia.ponow();

  expect(wyslane).toEqual([]);
});

it("nowe działanie czyści listę do ponowienia", () => {
  historia.wykonaj([[dodanie("a")]]);
  historia.cofnij();
  historia.wykonaj([[dodanie("b")]]);
  expect(poZmianie).toHaveBeenLastCalledWith(true, false);

  historia.ponow();

  expect(widoczne()).toEqual(["b"]);
});

it("działanie z kilku list cofa i ponawia w całości, od ostatniej listy", () => {
  historia.wykonaj([[dodanie("a")], [dodanie("b")]]);

  historia.cofnij();
  expect(widoczne()).toEqual([]);
  expect(wyslane.slice(2)).toEqual([[usuniecie("b")], [usuniecie("a")]]);
  historia.ponow();
  expect(widoczne()).toEqual(["a", "b"]);
});

it("przywraca usunięte elementy tylko po identyfikatorze, bo wygląd i autora pamięta serwer", () => {
  elementy.przyjmij(["a", "b"].map((id, i) => ({ operacja: "dodaj", element: { ...kropka(id), kolejnosc: i + 1 } })));
  historia.wykonaj([[usuniecie("b"), usuniecie("a")]]);

  historia.cofnij();

  expect(widoczne()).toEqual(["a", "b"]);
  expect(wyslane.at(-1)).toEqual([{ operacja: "dodaj", id: "a" }, { operacja: "dodaj", id: "b" }]);
});

it("cofa zmianę elementu do poprzedniego wyglądu", () => {
  const przed = kropka("a");
  const po = kreska.przesun(przed, 100, 0);
  historia.wykonaj([[{ operacja: "dodaj", element: przed }]]);
  historia.wykonaj([[{ operacja: "zmien", element: po }]]);

  historia.cofnij();
  expect(elementy.wObszarze(WSZEDZIE)).toEqual([przed]);
  historia.ponow();
  expect(elementy.wObszarze(WSZEDZIE)).toEqual([po]);
});

it("cofnięcie dodania elementu, którego ktoś już usunął, nie przeszkadza następnym", () => {
  historia.wykonaj([[dodanie("a")]]);
  historia.wykonaj([[dodanie("b")]]);
  elementy.przyjmij([{ operacja: "dodaj", element: { ...kropka("b"), kolejnosc: 2 } }]);
  elementy.przyjmij([{ operacja: "usun", id: "b" }]);

  historia.cofnij();
  historia.cofnij();

  expect(widoczne()).toEqual([]);
  expect(wyslane.slice(2)).toEqual([[usuniecie("b")], [usuniecie("a")]]);
});

it("przywrócenie wszystkiego, co usuwa jeden ruch gumką, mieści się w wiadomości", () => {
  const usuwane = Array.from({ length: NAJWIECEJ_ELEMENTOW }, () => usuniecie(crypto.randomUUID()));
  historia.wykonaj([usuwane]);
  historia.cofnij();

  const wiadomosc = JSON.stringify({ typ: "zmiana", id: crypto.randomUUID(), zmiany: wyslane.at(-1) });
  expect(wiadomosc.length).toBeLessThanOrEqual(MAKS_ROZMIAR);
});
