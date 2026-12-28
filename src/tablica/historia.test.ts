/** Testy historii na prawdziwych elementach: kolejność cofania, ponawianie, działania z wielu list i listy odrzucone. */
import { beforeEach, expect, it, vi } from "vitest";
import { MAKS_ROZMIAR } from "../polaczenie/protokol";
import { Elementy, type Lista, type MojaZmiana } from "./elementy";
import { WSZYSTKO } from "./geometria";
import { Historia } from "./historia";
import { NAJWIECEJ_ELEMENTOW } from "./narzedzia/gumka";
import { kreska, kreskaZPunktow } from "./rodzaje/kreska";

const kropka = (id: string) => kreskaZPunktow(id, { kolor: "#000000", grubosc: 20, krycie: 100 }, [{ x: 0, y: 0 }]);
const dodanie = (id: string): MojaZmiana => ({ operacja: "dodaj", element: kropka(id) });
const usuniecie = (id: string): MojaZmiana => ({ operacja: "usun", id });
const przesuniecie = (id: string, x: number): MojaZmiana => ({ operacja: "przesun", id, x, y: 0 });

let elementy: Elementy;
let historia: Historia;
let wyslane: MojaZmiana[][];
let listy: Lista[];
const poZmianie = vi.fn();
beforeEach(() => {
  elementy = new Elementy();
  wyslane = [];
  listy = [];
  poZmianie.mockClear();
  historia = new Historia(elementy, {
    wykonaj(lista) {
      elementy.wykonaj(lista);
      listy.push(lista);
      wyslane.push(lista.zmiany);
    },
    poZmianie,
  });
});
const widoczne = () => elementy.wObszarze(WSZYSTKO).map(({ id }) => id);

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
  expect(elementy.wObszarze(WSZYSTKO)).toEqual([przed]);
  historia.ponow();
  expect(elementy.wObszarze(WSZYSTKO)).toEqual([po]);
});

it("przesunięcie zachowuje wygląd i kolejność, a cofnięte oddaje miejsce, w którym element był przed nim", () => {
  elementy.przyjmij(["a", "b"].map((id, i) => ({ operacja: "dodaj", element: { ...kropka(id), kolejnosc: i + 1 } })));

  historia.wykonaj([[przesuniecie("a", 100)]]);
  elementy.zatwierdz(listy[0], { a: 1 });
  expect(elementy.wObszarze(WSZYSTKO)).toMatchObject([{ ...kropka("a"), x: 100 }, kropka("b")]);
  elementy.przyjmij([{ operacja: "zmien", element: { ...kropka("a"), x: 300, kolejnosc: 1 } }]);
  historia.wykonaj([[przesuniecie("a", 400)]]);
  historia.cofnij();

  expect(wyslane.at(-1)).toEqual([przesuniecie("a", 300)]);
  expect(elementy.wObszarze(WSZYSTKO)).toMatchObject([{ ...kropka("a"), x: 300 }, kropka("b")]);
});

it("zmianę kolejności kilku elementów cofa i ponawia naraz, podając listę zamiast miejsc", () => {
  elementy.przyjmij(["a", "b", "c"].map((id, i) => ({ operacja: "dodaj", element: { ...kropka(id), kolejnosc: i + 1 } })));

  historia.wykonaj([[{ operacja: "naWierzch", id: "a" }, { operacja: "naWierzch", id: "b" }]]);
  expect(widoczne()).toEqual(["c", "a", "b"]);
  historia.cofnij();
  expect(widoczne()).toEqual(["a", "b", "c"]);
  historia.ponow();
  expect(widoczne()).toEqual(["c", "a", "b"]);
  historia.cofnij();
  expect(widoczne()).toEqual(["a", "b", "c"]);

  const cofniecie = (id: string, numer: number) => ({ operacja: "cofnijKolejnosc", id, lista: listy[numer].id });
  expect(wyslane.slice(1)).toEqual([
    [cofniecie("b", 0), cofniecie("a", 0)],
    [cofniecie("a", 1), cofniecie("b", 1)],
    [cofniecie("b", 2), cofniecie("a", 2)],
  ]);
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

/** Serwer odrzuca listę o podanym numerze, licząc od zera w kolejności wysłania. */
function odrzuc(numer: number) {
  elementy.wycofaj(listy[numer]);
  historia.odrzucono(listy[numer].id);
}

it("odrzucone działanie znika z historii, także gdy zdążyłem je cofnąć", () => {
  historia.wykonaj([[dodanie("a")]]);
  historia.wykonaj([[dodanie("b")]]);
  historia.cofnij();

  odrzuc(1);
  expect(poZmianie).toHaveBeenLastCalledWith(true, false);
  odrzuc(0);
  expect(poZmianie).toHaveBeenLastCalledWith(false, false);
});

it("z działania o kilku listach cofa i ponawia tylko przyjęte", () => {
  historia.wykonaj([[dodanie("a")], [dodanie("b")], [dodanie("c")]]);
  odrzuc(1);

  historia.cofnij();
  expect(wyslane.slice(3)).toEqual([[usuniecie("c")], [usuniecie("a")]]);
  historia.ponow();
  expect(widoczne()).toEqual(["a", "c"]);
});

it("odrzucone cofnięcie i odrzucone ponowienie można powtórzyć", () => {
  historia.wykonaj([[dodanie("a")]]);
  historia.cofnij();
  odrzuc(1);
  expect(widoczne()).toEqual(["a"]);
  expect(poZmianie).toHaveBeenLastCalledWith(true, false);

  historia.cofnij();
  historia.ponow();
  odrzuc(3);
  expect(widoczne()).toEqual([]);
  expect(poZmianie).toHaveBeenLastCalledWith(false, true);

  historia.ponow();
  expect(widoczne()).toEqual(["a"]);
});

it("gdy z cofnięcia kilku list odrzucona jest jedna, da się dokończyć cofanie albo ponowić resztę", () => {
  historia.wykonaj([[dodanie("a")], [dodanie("b")]]);
  historia.cofnij(); // najpierw „b”, potem „a”
  odrzuc(3);
  expect(widoczne()).toEqual(["a"]);
  expect(poZmianie).toHaveBeenLastCalledWith(true, true);

  historia.ponow();
  expect(wyslane.at(-1)).toEqual([{ operacja: "dodaj", id: "b" }]);
  historia.cofnij();
  expect(widoczne()).toEqual([]);
});

it("działanie z odrzuconym cofnięciem wraca na swoje miejsce, pod nowsze", () => {
  historia.wykonaj([[dodanie("a")]]);
  historia.cofnij();
  historia.wykonaj([[dodanie("b")]]);
  odrzuc(1);
  expect(poZmianie).toHaveBeenLastCalledWith(true, false);

  historia.cofnij();
  expect(widoczne()).toEqual(["a"]);
  historia.cofnij();
  expect(widoczne()).toEqual([]);
});

it("po nowym działaniu odrzucone ponowienie nie wraca do ponowienia", () => {
  historia.wykonaj([[dodanie("a")]]);
  historia.cofnij();
  historia.ponow();
  historia.wykonaj([[dodanie("b")]]);
  odrzuc(2);

  historia.ponow();
  expect(widoczne()).toEqual(["b"]);
  expect(poZmianie).toHaveBeenLastCalledWith(true, false);
});

it("lista odrzucona od razu, jeszcze w trakcie wykonywania, nie trafia do historii", () => {
  historia = new Historia(elementy, { wykonaj: ({ id }) => historia.odrzucono(id), poZmianie });

  historia.wykonaj([[dodanie("a")], [dodanie("b")]]);

  expect(poZmianie, "przyciski są nadal nieaktywne").not.toHaveBeenCalled();
});

/** Moja kreska „wczesniejsza”, a po niej „przesuwana”, obie zapisane. Druga jest już przesunięta o 100. */
function przesunDruga() {
  const przesuwana = kropka("przesuwana");
  historia.wykonaj([[dodanie("wczesniejsza")]]);
  historia.wykonaj([[{ operacja: "dodaj", element: przesuwana }]]);
  historia.wykonaj([[przesuniecie("przesuwana", 100)]]);
  listy.forEach((lista, i) => elementy.zatwierdz(lista, i === 0 ? { wczesniejsza: 1 } : { przesuwana: 2 }));
  return przesuwana;
}

it("cofnięcie i ponowienie przesunięcia elementu, który ktoś usunął, nic nie wysyła i nie zatrzymuje wcześniejszych działań", () => {
  przesunDruga();
  elementy.przyjmij([{ operacja: "usun", id: "przesuwana" }]);

  historia.cofnij();
  expect(widoczne()).toEqual(["wczesniejsza"]);
  historia.ponow();
  expect(widoczne()).toEqual(["wczesniejsza"]);
  expect(wyslane).toHaveLength(3);

  historia.cofnij();
  historia.cofnij(); // dodanie przesuwanej
  historia.cofnij();
  expect(widoczne()).toEqual([]);
  expect(poZmianie).toHaveBeenLastCalledWith(false, true);
});

it("z przesunięcia kilku elementów cofa te, których nikt nie usunął", () => {
  const [a, b] = [kropka("a"), kropka("b")];
  elementy.przyjmij([a, b].map((element, i) => ({ operacja: "dodaj", element: { ...element, kolejnosc: i + 1 } })));
  historia.wykonaj([[przesuniecie("a", 100), przesuniecie("b", 100)]]);
  elementy.zatwierdz(listy[0], { a: 1, b: 2 });
  elementy.przyjmij([{ operacja: "usun", id: "b" }]);

  historia.cofnij();

  expect(wyslane.at(-1)).toEqual([przesuniecie("a", 0)]);
});

it("cofa przesunięcie elementu zapomnianego po odejściu daleko i takiego, który po usunięciu ktoś przywrócił", () => {
  const przesuwana = przesunDruga();
  elementy.przyjmij([{ operacja: "usun", id: "przesuwana" }]);
  elementy.przyjmij([{ operacja: "dodaj", element: { ...kreska.przesun(przesuwana, 100, 0), kolejnosc: 2 } }]);
  elementy.zapomnij(elementy.zSerwera(WSZYSTKO));
  expect(widoczne()).toEqual([]);

  historia.cofnij();

  expect(wyslane.at(-1)).toEqual([przesuniecie("przesuwana", 0)]);
  expect(widoczne()).toEqual(["przesuwana"]);
});

it("po odrzuconym cofnięciu przesunięcia „Cofnij” dotyczy wcześniejszego działania", () => {
  przesunDruga(); // a potem ktoś ją usuwa, o czym ta karta jeszcze nie wie
  historia.cofnij();
  odrzuc(3);
  expect(poZmianie).toHaveBeenLastCalledWith(true, false);

  historia.cofnij();

  expect(wyslane.at(-1)).toEqual([usuniecie("przesuwana")]);
});

it("po odrzuceniu wykonania mówi o tym temu, kto je zlecił, ale nie, gdy osoba zdążyła je cofnąć", () => {
  const poOdrzuceniu = vi.fn();
  historia.wykonaj([[dodanie("a")]], poOdrzuceniu);
  historia.cofnij();
  historia.odrzucono(listy[0].id);
  expect(poOdrzuceniu).not.toHaveBeenCalled();

  historia.wykonaj([[dodanie("b")]], poOdrzuceniu);
  historia.odrzucono(listy[2].id);
  expect(poOdrzuceniu).toHaveBeenCalledOnce();
});
