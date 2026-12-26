/** Testy podążania w rozmowie: dokąd ma iść widok, kiedy podążanie się kończy, co karta o nim mówi i co jest działaniem osoby. */
import { expect, it } from "vitest";
import { gniazdo, minelo, przygotujRozmowe, rozmowa, utrataSieci, zacznij } from "./rozmowa.atrapa";

const OLA = 1; // w atrapie ma karty 1 i 3
const JA = 2;
const widok = (x: number, reszta = {}) => ({ x, y: 0, szerokosc: 200, wysokosc: 100, przyblizenie: 1, temu: 0, ...reszta });
const obszar = (x: number) => ({ x0: x, y0: 0, x1: x + 200, y1: 100 });
const widokOli = (x: number, reszta = {}) => gniazdo().odbierz({ typ: "widok", karta: 1, ...widok(x, reszta) });
const wyslaneWidoki = () => gniazdo().wyslane.filter(({ typ }) => typ === "widok");

przygotujRozmowe();

/** Podążam za Olą, która patrzy na x = 1000, a od mojego ostatniego działania minęła sekunda. */
async function podazaj() {
  const rozpoczeta = zacznij();
  gniazdo().wpusc();
  widokOli(1000);
  await minelo(200); // mój pierwszy widok już poszedł i minął odstęp, więc następny wyjdzie od razu
  rozmowa.podazajZa(OLA);
  await minelo(1000);
  return rozpoczeta;
}

it("podaje kolejne cele, a panel dowiaduje się tylko, za kim idę", async () => {
  const { poCeluPodazania, stan, stany } = await podazaj();
  expect(stan()!.podazaZa).toBe(OLA);
  const przed = stany.length;

  widokOli(2000);

  expect(poCeluPodazania.mock.calls).toEqual([[null], [obszar(1000)], [obszar(2000)]]);
  expect(stany).toHaveLength(przed);
});

it("karta mówi, za kim idzie, a widok zmieniony przez podążanie nie jest działaniem", async () => {
  await podazaj();
  expect(wyslaneWidoki().at(-1), "włączenie jest działaniem").toMatchObject({ za: OLA, temu: 0 });

  rozmowa.patrzNa({ ...obszar(1000), przyblizenie: 1 });
  expect(wyslaneWidoki().at(-1)).toMatchObject({ x: 1000, za: OLA, temu: 1000 });

  await minelo(1000);
  rozmowa.podazajZa(null);
  expect(wyslaneWidoki().at(-1)).toMatchObject({ x: 1000, temu: 0 });
  expect(wyslaneWidoki().at(-1)).not.toHaveProperty("za");
});

it("gdy osoba idzie za mną, celu nie ma, ale podążanie trwa, dopóki ona sama nie ruszy", async () => {
  const { poCeluPodazania, stan } = await podazaj();

  widokOli(3000, { za: JA });
  expect(poCeluPodazania).toHaveBeenLastCalledWith(null);
  expect(stan()!.podazaZa).toBe(OLA);

  widokOli(4000);
  expect(poCeluPodazania).toHaveBeenLastCalledWith(obszar(4000));
});

it.each([
  ["wyjściu osoby", () => gniazdo().odbierz({ typ: "osoby", ty: 2, osoby: [{ karta: 2, konto: JA, nick: "kuba", kolor: 1 }] })],
  ["utracie widoku osoby", () => gniazdo().wpusc()],
])("po %s widok staje, a podążanie kończy się bez działania osoby i samo nie wraca", async (_, zdarzenie) => {
  const { poCeluPodazania, stan } = await podazaj();

  zdarzenie();
  expect(poCeluPodazania).toHaveBeenLastCalledWith(null);
  expect(stan()!.podazaZa).toBeNull();
  expect(wyslaneWidoki().at(-1)).toMatchObject({ temu: 1000 });
  expect(wyslaneWidoki().at(-1)).not.toHaveProperty("za");

  gniazdo().wpusc();
  poCeluPodazania.mockClear();
  widokOli(5000);
  expect(poCeluPodazania).not.toHaveBeenCalled();
});

it("zerwane połączenie kończy podążanie na stałe", async () => {
  const { stan } = await podazaj();

  utrataSieci();
  expect(stan()!.podazaZa).toBeNull();
  await minelo(500);
  gniazdo().wpusc();
  widokOli(5000);

  expect(stan()!.podazaZa).toBeNull();
  expect(wyslaneWidoki().at(-1)).not.toHaveProperty("za");
});
