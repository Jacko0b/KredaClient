/** Testy widoków w rozmowie: co karta mówi o swoim po powrocie połączenia i co o cudzych wie ekran. */
import { expect, it, vi } from "vitest";
import { gniazdo, minelo, przygotujRozmowe, rozmowa, utrataSieci, zacznij } from "./rozmowa.atrapa";

const widok = (x: number, temu = 0) => ({ x, y: 0, szerokosc: 200, wysokosc: 100, temu });
const obszar = (x: number) => ({ x0: x, y0: 0, x1: x + 200, y1: 100 });

przygotujRozmowe();

it("po powrocie połączenia podaje, jak dawno coś zrobiła, ale najwyżej 30 dni, a zmiana tablicy też jest działaniem", async () => {
  const { dodaj } = zacznij();
  gniazdo().wpusc();
  await minelo(1000);
  const ostatni = () => gniazdo().wyslane.filter(({ typ }) => typ === "widok").at(-1);

  utrataSieci();
  await minelo(500);
  gniazdo().wpusc();
  expect(ostatni()).toMatchObject({ temu: 1500 });

  dodaj("a");
  await minelo(100);
  expect(ostatni(), "wysłany 100 ms po działaniu, bo wcześniej poszedł poprzedni").toMatchObject({ temu: 100 });

  utrataSieci();
  vi.setSystemTime(Date.now() + 40 * 24 * 3600 * 1000);
  await minelo(500);
  gniazdo().wpusc();
  expect(ostatni()).toMatchObject({ temu: 2_592_000_000 });
});

it("ekran dowiaduje się tylko, że widok jest znany, a nie o każdej jego zmianie", () => {
  const { stan, stany } = zacznij();
  gniazdo().wpusc();
  const znane = () => stan()!.osoby.map(({ nick, znanyWidok }) => [nick, znanyWidok]);
  expect(znane()).toEqual([["kuba", false], ["ola", false]]);

  gniazdo().odbierz({ typ: "widok", karta: 3, ...widok(1) });
  expect(znane()).toEqual([["kuba", false], ["ola", true]]);
  const przed = stany.length;
  gniazdo().odbierz({ typ: "widok", karta: 3, ...widok(2) });
  expect(stany).toHaveLength(przed);
  expect(rozmowa.widokOsoby(1)).toEqual(obszar(2));

  utrataSieci();
  expect(rozmowa.widokOsoby(1)).toBeUndefined();
});
