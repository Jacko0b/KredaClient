/** Testy pisania na tablicy z prawdziwym polem: co po zakończeniu trafia na tablicę i co się dzieje, gdy ktoś inny zmienia ten sam tekst. */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Czcionka } from "./czcionka";
import { Elementy, type Lista, type MojaZmiana } from "./elementy";
import { WSZYSTKO } from "./geometria";
import { Historia } from "./historia";
import { udawajPismo } from "./pismo.atrapa";
import { utworzPisanie } from "./pisanie";
import type { Tekst } from "./rodzaje/tekst";

const TEKST: Tekst = {
  id: "t", rodzaj: "tekst", x: 1000, y: 1000, szerokosc: 600, wysokosc: 324,
  fragmenty: [{ tekst: "stary", rozmiar: 240, kolor: "#ff0000" }],
};
const MIEJSCE = { x: 500, y: 700 };

beforeEach(() => {
  udawajPismo();
  vi.stubGlobal("visualViewport", new EventTarget());
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function przygotuj(wczytaj: () => Promise<void> = async () => {}) {
  const kontener = document.createElement("div");
  document.body.append(kontener);
  const elementy = new Elementy();
  elementy.przyjmij([{ operacja: "dodaj", element: { ...TEKST, kolejnosc: 1 } }]);
  const zmiany: MojaZmiana[][] = [];
  const listy: Lista[] = [];
  const historia = new Historia(elementy, {
    wykonaj(lista) {
      elementy.wykonaj(lista);
      listy.push(lista);
      zmiany.push(lista.zmiany);
    },
    poZmianie() {},
  });
  /** Serwer odrzuca ostatnią listę, tak jak zmianę elementu, którego nie ma. */
  const odrzucOstatnia = () => {
    elementy.wycofaj(listy.at(-1)!);
    historia.odrzucono(listy.at(-1)!.id);
  };
  const sluchacze = { poPisaniu: vi.fn(), poEscape: vi.fn(), poBledziePisania: vi.fn() };
  const pisanie = utworzPisanie({
    kontener,
    widok: { x: 0, y: 0, przyblizenie: 1 },
    elementy,
    czcionka: { wczytaj, gotowa: () => true, usun() {} } satisfies Czcionka,
    przesunWidok: vi.fn(),
    odswiezGotowe: vi.fn(),
    odswiezNaZywo: vi.fn(),
    wykonaj: (dzialanie, poOdrzuceniu) => historia.wykonaj(dzialanie, poOdrzuceniu),
  }, sluchacze);
  elementy.poZmianie = pisanie.nadazZaZmianami;
  const pole = () => kontener.querySelector("textarea");
  const wpisz = (tekst: string) => {
    pole()!.value = tekst;
    pole()!.dispatchEvent(new InputEvent("input"));
  };
  return { elementy, zmiany, historia, odrzucOstatnia, pisanie, pole, wpisz, ...sluchacze };
}

/** Pisanie z wczytanym już edytorem. */
async function przygotujWczytane() {
  const przygotowane = await przygotuj();
  przygotowane.pisanie.pisz(MIEJSCE);
  await vi.waitFor(() => expect(przygotowane.pole()).not.toBeNull());
  przygotowane.pisanie.zakoncz();
  przygotowane.poPisaniu.mockClear();
  return przygotowane;
}

it("nowy tekst trafia na tablicę jedną zmianą po wyjściu z pola, wyśrodkowany w pionie na kliknięciu", async () => {
  const { pisanie, pole, wpisz, zmiany, poPisaniu } = await przygotujWczytane();
  pisanie.pisz(MIEJSCE);
  expect(document.activeElement).toBe(pole());
  wpisz("ab\ncde");
  expect(pisanie.pisany()).toMatchObject([{ szerokosc: 360, wysokosc: 648 }]);
  expect(zmiany).toEqual([]);

  pole()!.blur();
  expect(pole()).toBeNull();
  expect(zmiany).toEqual([[{
    operacja: "dodaj",
    element: {
      id: expect.any(String), rodzaj: "tekst", x: 500, y: 538, szerokosc: 360, wysokosc: 648,
      fragmenty: [{ tekst: "ab\ncde", rozmiar: 240, kolor: "#000000" }],
    },
  }]]);
  expect(poPisaniu.mock.calls).toEqual([[true], [false]]);
});

it("puste nowe pole i nietknięty tekst niczego nie wysyłają", async () => {
  const { pisanie, wpisz, zmiany } = await przygotujWczytane();
  pisanie.pisz(MIEJSCE);
  wpisz("  \n ");
  pisanie.zakoncz();
  pisanie.pisz(MIEJSCE, TEKST);
  wpisz("nowy");
  wpisz("stary");
  pisanie.zakoncz();
  expect(zmiany).toEqual([]);
});

it("poprawka zmienia ten sam tekst i zachowuje jego wygląd, a wymazanie treści go usuwa", async () => {
  const { pisanie, wpisz, zmiany } = await przygotujWczytane();
  pisanie.pisz(MIEJSCE, TEKST);
  expect(pisanie.poprawia("t")).toBe(true);
  wpisz("nowy tekst");
  pisanie.zakoncz();
  expect(pisanie.poprawia("t")).toBe(false);
  pisanie.pisz(MIEJSCE, TEKST);
  wpisz(" ");
  pisanie.zakoncz();
  expect(zmiany).toMatchObject([
    [{ operacja: "zmien", element: { ...TEKST, szerokosc: 1200, fragmenty: [{ tekst: "nowy tekst", rozmiar: 240, kolor: "#ff0000" }] } }],
    [{ operacja: "usun", id: "t" }],
  ]);
});

it("gdy ktoś przesunie poprawiany tekst, poprawka zostaje w nowym miejscu", async () => {
  const { elementy, pisanie, wpisz, zmiany } = await przygotujWczytane();
  pisanie.pisz(MIEJSCE, TEKST);
  wpisz("nowy");
  elementy.przyjmij([{ operacja: "zmien", element: { ...TEKST, x: 5000, y: 6000, kolejnosc: 1 } }]);
  expect(pisanie.pisany()).toMatchObject([{ x: 5000, y: 6000, fragmenty: [{ tekst: "nowy" }] }]);
  pisanie.zakoncz();
  expect(zmiany).toMatchObject([[{ operacja: "zmien", element: { id: "t", x: 5000, y: 6000 } }]]);
});

it("gdy ktoś usunie poprawiany tekst, zmieniona treść wraca jako nowy, a nietknięta nie", async () => {
  const { elementy, pisanie, wpisz, zmiany } = await przygotujWczytane();
  pisanie.pisz(MIEJSCE, TEKST);
  wpisz("nowy");
  elementy.przyjmij([{ operacja: "usun", id: "t" }]);
  pisanie.zakoncz();
  expect(zmiany).toMatchObject([[{ operacja: "dodaj", element: { x: 1000, fragmenty: [{ tekst: "nowy" }] } }]]);
  expect(zmiany[0][0]).not.toMatchObject({ element: { id: "t" } });

  elementy.przyjmij([{ operacja: "dodaj", element: { ...TEKST, kolejnosc: 2 } }]);
  pisanie.pisz(MIEJSCE, TEKST);
  elementy.przyjmij([{ operacja: "usun", id: "t" }]);
  pisanie.zakoncz();
  expect(zmiany).toHaveLength(1);
});

it("tekst zapomniany po odjechaniu daleko zmienia się i usuwa pod tym samym id, a „Cofnij” oddaje poprzednią treść", async () => {
  const { elementy, historia, pisanie, wpisz, zmiany } = await przygotujWczytane();
  pisanie.pisz(MIEJSCE, TEKST);
  wpisz("nowy");
  elementy.zapomnij(elementy.zSerwera(WSZYSTKO));
  pisanie.zakoncz();
  historia.cofnij();
  expect(zmiany).toMatchObject([
    [{ operacja: "zmien", element: { id: "t", fragmenty: [{ tekst: "nowy" }] } }],
    [{ operacja: "zmien", element: TEKST }],
  ]);

  pisanie.pisz(MIEJSCE, TEKST);
  wpisz("");
  elementy.zapomnij(elementy.zSerwera(WSZYSTKO));
  pisanie.zakoncz();
  historia.cofnij();
  expect(zmiany.slice(2)).toEqual([[{ operacja: "usun", id: "t" }], [{ operacja: "dodaj", id: "t" }]]);
});

it("gdy karta przegapiła usunięcie poprawianego tekstu, po odrzuceniu poprawki treść wraca jako nowy tekst", async () => {
  const { elementy, historia, odrzucOstatnia, pisanie, wpisz, zmiany } = await przygotujWczytane();
  pisanie.pisz(MIEJSCE, TEKST);
  wpisz("nowy");
  elementy.zapomnij(elementy.zSerwera(WSZYSTKO)); // po powrocie połączenia kawałek przychodzi już bez tego tekstu
  pisanie.zakoncz();
  odrzucOstatnia();

  expect(zmiany).toHaveLength(2);
  expect(zmiany[1]).toMatchObject([{ operacja: "dodaj", element: { fragmenty: [{ tekst: "nowy" }] } }]);
  expect(elementy.wObszarze(WSZYSTKO)).toMatchObject([{ id: expect.not.stringMatching(/^t$/), fragmenty: [{ tekst: "nowy" }] }]);

  odrzucOstatnia();
  expect(zmiany, "odrzuconego nowego tekstu nie dodaje bez końca").toHaveLength(2);
  historia.cofnij();
  expect(zmiany).toHaveLength(2);
});

it("mówi o limicie, gdy za długi tekst wpisze klawiatura, której nie da się zatrzymać, a po skróceniu przestaje", async () => {
  const { pisanie, wpisz, poBledziePisania } = await przygotujWczytane();
  pisanie.pisz(MIEJSCE);
  wpisz("a".repeat(10_001));
  expect(pisanie.pisany()[0].fragmenty[0].tekst).toHaveLength(10_000);
  expect(poBledziePisania).toHaveBeenLastCalledWith("zaDlugi");
  wpisz("a".repeat(10_000));
  expect(poBledziePisania).toHaveBeenLastCalledWith(null);
});

it("Escape kończy pisanie i oddaje fokus, ale w trakcie składania znaku należy do klawiatury", async () => {
  const { pisanie, pole, poEscape } = await przygotujWczytane();
  pisanie.pisz(MIEJSCE);
  pole()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", isComposing: true }));
  expect(pole()).not.toBeNull();
  pole()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  expect(pole()).toBeNull();
  expect(poEscape).toHaveBeenCalledOnce();
});

it("kliknięcie przed końcem wczytywania otwiera pole później, chyba że osoba z niego zrezygnuje", async () => {
  let wczytano!: () => void;
  const { pisanie, pole } = await przygotuj(() => new Promise((gotowe) => { wczytano = gotowe; }));
  pisanie.pisz(MIEJSCE);
  pisanie.zrezygnuj();
  pisanie.pisz(MIEJSCE);
  expect(pole()).toBeNull();
  wczytano();
  await vi.waitFor(() => expect(pole()).not.toBeNull());

  const drugie = await przygotuj(() => new Promise((gotowe) => { wczytano = gotowe; }));
  drugie.pisanie.pisz(MIEJSCE);
  drugie.pisanie.zrezygnuj();
  wczytano();
  await new Promise((dalej) => setTimeout(dalej));
  expect(drugie.pole()).toBeNull();
});

it("o nieudanym wczytaniu mówi dopiero po kliknięciu, a następne kliknięcie próbuje od nowa", async () => {
  const wczytaj = vi.fn(async () => {}).mockRejectedValueOnce(new Error()).mockRejectedValueOnce(new Error());
  const { pisanie, pole, poBledziePisania } = await przygotuj(wczytaj);
  pisanie.przygotuj();
  await vi.waitFor(() => expect(wczytaj).toHaveBeenCalledTimes(1));
  await new Promise((dalej) => setTimeout(dalej));
  expect(poBledziePisania).not.toHaveBeenCalled();

  pisanie.pisz(MIEJSCE);
  await vi.waitFor(() => expect(poBledziePisania).toHaveBeenLastCalledWith("wczytywanie"));
  pisanie.pisz(MIEJSCE);
  expect(poBledziePisania).toHaveBeenLastCalledWith(null);
  await vi.waitFor(() => expect(pole()).not.toBeNull());
});
