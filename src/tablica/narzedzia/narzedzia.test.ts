/** Testy ołówka, zakreślacza, gumki, lasera i zaznaczania na prawdziwych elementach, bez płótna i zdarzeń przeglądarki. */
import { expect, it, vi } from "vitest";
import { Elementy, type Zmiana } from "../elementy";
import { WSZYSTKO } from "../geometria";
import type { ElementTablicy } from "../rodzaje";
import { kreskaZPunktow, punktyKreski } from "../rodzaje/kreska";
import { utworzZaznaczenie } from "../zaznaczenie";
import { gumka, NAJWIECEJ_ELEMENTOW } from "./gumka";
import { laser } from "./laser";
import { olowek } from "./olowek";
import { NAJWIECEJ_PUNKTOW } from "./prowadzenieKreski";
import { zakreslacz } from "./zakreslacz";
import { zaznaczanie } from "./zaznaczanie";

const STYL = { kolor: "#f76c00", grubosc: 30, krycie: 100 };

function przygotuj() {
  const elementy = new Elementy();
  const zmiany: Zmiana[][] = [];
  const naZywo: ElementTablicy[][] = [];
  const ukryte: string[][] = [];
  const dlugoscNaTablicy = (piksele: number) => piksele * 10;
  const odswiez = vi.fn();
  const zaznaczenie = utworzZaznaczenie(elementy, odswiez, dlugoscNaTablicy);
  elementy.poZmianie = zaznaczenie.nadaz;
  const otoczenie = {
    styl: STYL,
    dlugoscNaTablicy,
    trafione: elementy.trafione.bind(elementy),
    przesunWidok: () => {},
    swiec: () => {},
    pokazNaZywo: (pokazane: ElementTablicy[]) => void naZywo.push(pokazane),
    ukryj: (doUkrycia: string[]) => void ukryte.push(doUkrycia),
    zaznacz: zaznaczenie.zaznacz,
    zaznaczone: zaznaczenie.elementy,
    wRamce: zaznaczenie.obejmuje,
    przenies: zaznaczenie.przenies,
    wykonaj(listy: Zmiana[][]) {
      listy.forEach((lista) => elementy.wykonaj({ id: crypto.randomUUID(), zmiany: lista }));
      zmiany.push(...listy);
    },
  };
  return { elementy, zmiany, naZywo, ukryte, zaznaczenie, odswiez, otoczenie };
}

/** Pozioma kreska od x=0 do x=5000. */
const pozioma = (id: string, y: number) => kreskaZPunktow(id, STYL, [{ x: 0, y }, { x: 5000, y }]);

function dodaj(elementy: Elementy, ...kreski: ElementTablicy[]) {
  elementy.wykonaj({ id: "lista", zmiany: kreski.map((element) => ({ operacja: "dodaj", element })) });
}

it("ołówek pokazuje kreskę na żywo, a po puszczeniu dodaje ją bez zbędnych punktów", () => {
  const { elementy, zmiany, naZywo, otoczenie } = przygotuj();
  const narzedzie = olowek(otoczenie);

  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.przesunieto([{ x: 100, y: 0 }, { x: 200, y: 0 }]);
  expect(naZywo.at(-1)).toMatchObject([{ przesuniecia: [[100, 0], [100, 0]], ...STYL }]);
  expect(zmiany).toEqual([]);
  narzedzie.puszczono();

  expect(naZywo.at(-1)).toEqual([]);
  expect(elementy.wObszarze(WSZYSTKO)).toMatchObject([{ rodzaj: "kreska", x: 0, y: 0, przesuniecia: [[200, 0]] }]);
});

it("ołówek zgłasza do odświeżenia tylko nowe punkty i koniec linii, który przez nie zmienia kształt", () => {
  const { otoczenie } = przygotuj();
  const pokazNaZywo = vi.fn();
  const narzedzie = olowek({ ...otoczenie, pokazNaZywo });

  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.przesunieto([{ x: 500, y: 0 }, { x: 1000, y: 0 }, { x: 1050, y: 0 }]);
  narzedzie.przesunieto([{ x: 1100, y: 50 }]);

  expect(pokazNaZywo).toHaveBeenLastCalledWith(expect.anything(), { x0: 485, y0: -15, x1: 1115, y1: 65 });
});

it("ołówek pomija punkty bliżej niż 3 px, ale kończy linię tam, gdzie puszczono wskaźnik", () => {
  const { elementy, naZywo, otoczenie } = przygotuj();
  const narzedzie = olowek(otoczenie);

  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.przesunieto([{ x: 10, y: 0 }, { x: 20, y: 10 }, { x: 30, y: 0 }, { x: 40, y: 0 }]);
  expect(naZywo.at(-1)).toMatchObject([{ przesuniecia: [[30, 0]] }]);
  narzedzie.puszczono();

  expect(elementy.wObszarze(WSZYSTKO)).toMatchObject([{ x: 0, y: 0, przesuniecia: [[40, 0]] }]);
});

it("ołówek zachowuje bliski punkt, gdy pen zmienił w nim grubość linii", () => {
  const { naZywo, otoczenie } = przygotuj();
  const narzedzie = olowek(otoczenie);

  narzedzie.nacisnieto({ x: 0, y: 0, nacisk: 100 });
  narzedzie.przesunieto([{ x: 10, y: 0, nacisk: 110 }, { x: 20, y: 0, nacisk: 900 }]);

  expect(naZywo.at(-1)).toMatchObject([{ przesuniecia: [[0, 0, 100], [20, 0, 900]] }]);
});

it("ołówek po samym kliknięciu zostawia kropkę", () => {
  const { elementy, otoczenie } = przygotuj();
  const narzedzie = olowek(otoczenie);

  narzedzie.nacisnieto({ x: 7, y: 8 });
  narzedzie.puszczono();

  expect(elementy.wObszarze(WSZYSTKO)).toMatchObject([{ x: 7, y: 8, przesuniecia: [] }]);
});

it("ołówek dzieli kreskę za długą dla protokołu na części, które stykają się w środku odcinka", () => {
  const { elementy, otoczenie } = przygotuj();
  const narzedzie = olowek(otoczenie);
  const zygzak = Array.from({ length: 2 * NAJWIECEJ_PUNKTOW }, (_, i) => ({ x: i * 10, y: (i % 2) * 500 }));

  narzedzie.nacisnieto(zygzak[0]);
  narzedzie.przesunieto(zygzak.slice(1));
  narzedzie.puszczono();

  const czesci = elementy
    .wObszarze(WSZYSTKO)
    .flatMap((element) => (element.rodzaj === "kreska" ? [punktyKreski(element)] : []));
  expect(czesci).toHaveLength(3);
  czesci.forEach((punkty) => expect(punkty.length).toBeLessThanOrEqual(NAJWIECEJ_PUNKTOW));
  expect(czesci[1][0]).toEqual(czesci[0].at(-1));
  expect(czesci[2][0]).toEqual(czesci[1].at(-1));
  expect(czesci[2].at(-1)).toMatchObject(zygzak.at(-1)!);
  const [przed, po] = [czesci[0].at(-2)!, czesci[1][1]];
  expect(czesci[1][0]).toMatchObject({ x: (przed.x + po.x) / 2, y: (przed.y + po.y) / 2 });
  expect(czesci.flatMap((punkty, i) => punkty.slice(i === 0 ? 0 : 1, i === 2 ? undefined : -1))).toEqual(
    zygzak.map((punkt) => expect.objectContaining(punkt)),
  );
});

it("zakreślacz pomija nacisk pena na żywo i w gotowej kresce", () => {
  const { elementy, naZywo, otoczenie } = przygotuj();
  const narzedzie = zakreslacz(otoczenie);

  narzedzie.nacisnieto({ x: 0, y: 0, nacisk: 100 });
  narzedzie.przesunieto([{ x: 100, y: 0, nacisk: 500 }, { x: 100, y: 100, nacisk: 900 }]);
  expect(naZywo.at(-1)).toMatchObject([{ przesuniecia: [[100, 0], [0, 100]] }]);
  narzedzie.puszczono();

  expect(elementy.wObszarze(WSZYSTKO)).toMatchObject([{ przesuniecia: [[100, 0], [0, 100]] }]);
});

it("bardzo długa kreska zakreślacza jest jednym elementem, który mieści się w protokole", () => {
  const { elementy, otoczenie } = przygotuj();
  const narzedzie = zakreslacz(otoczenie);
  // Pętelki o promieniu 10 px z punktem co 3 px: przy zwykłej tolerancji potrzebne są wszystkie.
  const petelki = Array.from({ length: 2 * NAJWIECEJ_PUNKTOW }, (_, i) => ({
    x: Math.round(i * 8 + 100 * Math.cos(i * 0.3)),
    y: Math.round(100 * Math.sin(i * 0.3)),
  }));

  narzedzie.nacisnieto(petelki[0]);
  narzedzie.przesunieto(petelki.slice(1));
  narzedzie.puszczono();

  const kreski = elementy.wObszarze(WSZYSTKO);
  expect(kreski).toHaveLength(1);
  const punkty = punktyKreski(kreski[0]);
  expect(punkty.length).toBeLessThanOrEqual(NAJWIECEJ_PUNKTOW);
  expect([punkty[0], punkty.at(-1)]).toMatchObject([petelki[0], petelki.at(-1)!]);
});

it("gumka po puszczeniu usuwa jedną listą elementy przecięte szybkim ruchem, a inne zostawia", () => {
  const { elementy, zmiany, ukryte, otoczenie } = przygotuj();
  const daleka = pozioma("daleka", 9000);
  dodaj(elementy, pozioma("a", 0), pozioma("b", 1000), daleka);
  const narzedzie = gumka(otoczenie);

  narzedzie.nacisnieto({ x: 2000, y: -3000 });
  narzedzie.przesunieto([{ x: 2000, y: 3000 }]);
  narzedzie.przesunieto([{ x: 2000, y: -3000 }]); // z powrotem przez te same
  expect(ukryte.at(-1)).toEqual(["a", "b"]);
  expect(zmiany).toEqual([]);
  narzedzie.puszczono();

  expect(zmiany).toEqual([[{ operacja: "usun", id: "a" }, { operacja: "usun", id: "b" }]]);
  expect(ukryte.at(-1)).toEqual([]);
  expect(elementy.wObszarze(WSZYSTKO)).toEqual([daleka]);
});

it("gumka po pustym miejscu niczego nie zmienia, a samym kliknięciem usuwa", () => {
  const { elementy, zmiany, otoczenie } = przygotuj();
  dodaj(elementy, pozioma("a", 0));
  const narzedzie = gumka(otoczenie);

  narzedzie.nacisnieto({ x: 0, y: 3000 });
  narzedzie.przesunieto([{ x: 5000, y: 3000 }]);
  narzedzie.puszczono();
  expect(zmiany).toEqual([]);

  narzedzie.nacisnieto({ x: 2000, y: 0 });
  narzedzie.puszczono();
  expect(zmiany).toEqual([[{ operacja: "usun", id: "a" }]]);
});

it("gumka po przerwanym ruchu zaczyna od nowa", () => {
  const { elementy, zmiany, otoczenie } = przygotuj();
  dodaj(elementy, pozioma("a", 0), pozioma("b", 1000));
  const narzedzie = gumka(otoczenie);

  narzedzie.nacisnieto({ x: 2000, y: 0 }); // drugi palec przerywa, więc `puszczono` nie ma
  narzedzie.nacisnieto({ x: 2000, y: 1000 });
  narzedzie.puszczono();

  expect(zmiany).toEqual([[{ operacja: "usun", id: "b" }]]);
});

it("jedno przeciągnięcie gumką usuwa najwyżej tyle, ile mieści wiadomość, a następne resztę", () => {
  const { elementy, zmiany, ukryte, otoczenie } = przygotuj();
  const kreski = Array.from({ length: NAJWIECEJ_ELEMENTOW + 5 }, () => pozioma(crypto.randomUUID(), 0));
  dodaj(elementy, ...kreski);
  const narzedzie = gumka(otoczenie);

  narzedzie.nacisnieto({ x: 2000, y: 0 });
  expect(ukryte.at(-1)).toHaveLength(NAJWIECEJ_ELEMENTOW);
  narzedzie.puszczono();
  const wiadomosc = JSON.stringify({ typ: "zmiana", id: crypto.randomUUID(), zmiany: zmiany[0] });
  expect(wiadomosc.length).toBeLessThanOrEqual(64 * 1024);

  narzedzie.nacisnieto({ x: 2000, y: 0 });
  narzedzie.puszczono();
  expect(zmiany.map((lista) => lista.length)).toEqual([NAJWIECEJ_ELEMENTOW, 5]);
  expect(elementy.wObszarze(WSZYSTKO)).toEqual([]);
});

it("laser zaczyna każdą część w końcu poprzedniej, a ruch bez punktów pomija", () => {
  const swiec = vi.fn();
  const narzedzie = laser({ swiec });

  narzedzie.nacisnieto({ x: 0, y: 0 });
  narzedzie.przesunieto([{ x: 10, y: 0 }, { x: 20, y: 0 }]);
  narzedzie.przesunieto([]);
  narzedzie.przesunieto([{ x: 30, y: 0 }]);

  expect(swiec.mock.calls).toEqual([
    [[{ x: 0, y: 0 }]],
    [[{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }]],
    [[{ x: 20, y: 0 }, { x: 30, y: 0 }]],
  ]);
});

/** Zaznaczanie nad kreskami „dolna” (y=0) i „gorna” (y=100). Leżą tak blisko, że palec sięga obu. */
function przygotujZaznaczanie() {
  const przygotowane = przygotuj();
  dodaj(przygotowane.elementy, pozioma("dolna", 0), pozioma("gorna", 100));
  const zaznaczone = () => przygotowane.zaznaczenie.elementy().map(({ id }) => id);
  return { ...przygotowane, zaznaczone, narzedzie: zaznaczanie(przygotowane.otoczenie) };
}

it("zaznaczanie wybiera najwyższy element, a klik obok, także wewnątrz ramki, odznacza dopiero po puszczeniu", () => {
  const { zaznaczone, zmiany, narzedzie } = przygotujZaznaczanie();

  narzedzie.nacisnieto({ x: 1000, y: 50 }); // obie są w promieniu
  narzedzie.puszczono();
  expect(zaznaczone()).toEqual(["gorna"]);

  narzedzie.nacisnieto({ x: 1000, y: 190 }); // 7,5 px od kreski, czyli w ramce
  expect(zaznaczone()).toEqual(["gorna"]);
  narzedzie.puszczono();
  expect(zaznaczone()).toEqual([]);
  expect(zmiany).toEqual([]);
});

it("palec trafia z daleka, ale element dokładnie pod nim wygrywa z wyższym obok", () => {
  const { zaznaczone, narzedzie } = przygotujZaznaczanie();

  narzedzie.nacisnieto({ x: 1000, y: 300 });
  expect(zaznaczone()).toEqual([]);
  narzedzie.nacisnieto({ x: 1000, y: 300, palec: true });
  expect(zaznaczone()).toEqual(["gorna"]);
  narzedzie.nacisnieto({ x: 1000, y: 0, palec: true });
  expect(zaznaczone()).toEqual(["dolna"]);
});

it("ruch do 5 px to jeszcze kliknięcie, a dalszy przesuwa od miejsca naciśnięcia jedną zmianą", () => {
  const { elementy, zmiany, zaznaczenie, narzedzie } = przygotujZaznaczanie();

  narzedzie.nacisnieto({ x: 1000, y: 0 });
  narzedzie.przesunieto([{ x: 1050, y: 0 }]);
  expect(zaznaczenie.przenoszone()).toEqual([]);
  narzedzie.przesunieto([{ x: 1060, y: 0 }]);
  expect(zaznaczenie.przenoszone()).toMatchObject([{ id: "dolna", x: 60, y: 0 }]);
  narzedzie.przesunieto([{ x: 1000, y: 30 }]); // po ruszeniu próg już się nie liczy
  expect(elementy.znajdz("dolna")?.element).toMatchObject({ x: 0, y: 0 });
  narzedzie.puszczono();

  expect(zmiany).toEqual([[{ operacja: "zmien", element: { ...pozioma("dolna", 0), y: 30 } }]]);
  expect(zaznaczenie.przenoszone()).toEqual([]);
});

it("ruch bez punktów, na przykład po naciśnięciu drugiego przycisku myszy, niczego nie zmienia", () => {
  const { zmiany, narzedzie } = przygotujZaznaczanie();

  narzedzie.nacisnieto({ x: 1000, y: 0 });
  narzedzie.przesunieto([]);
  narzedzie.przesunieto([{ x: 2000, y: 0 }]);
  narzedzie.przesunieto([]);
  narzedzie.puszczono();

  expect(zmiany).toMatchObject([[{ operacja: "zmien", element: { id: "dolna", x: 1000, y: 0 } }]]);
});

it("ramka rysuje się od nowa, gdy ruszy się zaznaczony element, a nie po cudzej zmianie obok", () => {
  const { elementy, otoczenie, odswiez } = przygotujZaznaczanie();
  otoczenie.zaznacz(["dolna"]);
  odswiez.mockClear();

  elementy.przyjmij([{ operacja: "dodaj", element: { ...pozioma("cudza", 1000), kolejnosc: 1 } }]);
  expect(odswiez).not.toHaveBeenCalled();
  otoczenie.wykonaj([[{ operacja: "zmien", element: pozioma("dolna", 500) }]]);
  expect(odswiez).toHaveBeenCalledTimes(2); // stare i nowe miejsce
});

it("powrót na start nie jest zmianą, a element zostaje zaznaczony", () => {
  const { zmiany, zaznaczone, narzedzie } = przygotujZaznaczanie();

  narzedzie.nacisnieto({ x: 1000, y: 0 });
  narzedzie.przesunieto([{ x: 2000, y: 0 }]);
  narzedzie.przesunieto([{ x: 1000, y: 0 }]);
  narzedzie.puszczono();

  expect(zmiany).toEqual([]);
  expect(zaznaczone()).toEqual(["dolna"]);
});

it("z pustego miejsca przesuwa się tylko to, co jest w ramce, a poza nią ruch odznacza", () => {
  const { zmiany, zaznaczone, otoczenie, narzedzie } = przygotujZaznaczanie();
  const przeciagnij = (y: number) => {
    narzedzie.nacisnieto({ x: 1000, y });
    narzedzie.przesunieto([{ x: 2000, y }]);
    narzedzie.puszczono();
  };
  otoczenie.zaznacz(["gorna"]);

  przeciagnij(190);
  expect(zmiany).toMatchObject([[{ operacja: "zmien", element: { id: "gorna", x: 1000 } }]]);
  expect(zaznaczone()).toEqual(["gorna"]);
  przeciagnij(200);
  expect(zmiany).toHaveLength(1);
  expect(zaznaczone()).toEqual([]);
});

it("przenoszony element, który ktoś usunie, znika od razu i nic nie wychodzi, a przesunięty zostaje pod wskaźnikiem", () => {
  const { elementy, zmiany, zaznaczenie, zaznaczone, narzedzie } = przygotujZaznaczanie();
  const zSerwera = { ...pozioma("cudza", 5000), kolejnosc: 1 };
  elementy.przyjmij([{ operacja: "dodaj", element: zSerwera }]);
  const chwyc = () => {
    narzedzie.nacisnieto({ x: 1000, y: 5000 });
    narzedzie.przesunieto([{ x: 1000, y: 6000 }]);
  };

  chwyc();
  elementy.przyjmij([{ operacja: "zmien", element: { ...zSerwera, y: 5010 } }]);
  expect(zaznaczenie.przenoszone()).toMatchObject([{ y: 6000 }]);
  narzedzie.przesunieto([{ x: 1000, y: 5000 }]);
  narzedzie.przesunieto([{ x: 1000, y: 6000 }]);
  elementy.przyjmij([{ operacja: "usun", id: "cudza" }]);
  expect(zaznaczenie.przenoszone()).toEqual([]);
  narzedzie.przesunieto([{ x: 1000, y: 7000 }]);
  expect(zaznaczenie.przenoszone()).toEqual([]);
  narzedzie.puszczono();

  expect(zmiany).toEqual([]);
  expect(zaznaczone()).toEqual([]);
});
