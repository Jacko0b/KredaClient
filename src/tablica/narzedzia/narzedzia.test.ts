/** Testy ołówka, zakreślacza, gumki, lasera i zaznaczania na prawdziwych elementach, bez płótna i zdarzeń przeglądarki. */
import { describe, expect, it, vi } from "vitest";
import { Elementy, type MojaZmiana } from "../elementy";
import { WSZYSTKO, type Punkt } from "../geometria";
import { Historia } from "../historia";
import type { ElementTablicy } from "../rodzaje";
import { kreskaZPunktow, punktyKreski, type Kreska } from "../rodzaje/kreska";
import { ksztaltMiedzy } from "../rodzaje/ksztalt";
import { strzalkaMiedzy } from "../rodzaje/strzalka";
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
  const zmiany: MojaZmiana[][] = [];
  const naZywo: ElementTablicy[][] = [];
  const ukryte: string[][] = [];
  const dlugoscNaTablicy = (piksele: number) => piksele * 10;
  const odswiez = vi.fn();
  const zaznaczenie = utworzZaznaczenie(elementy, odswiez, dlugoscNaTablicy, {});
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
    przelacz: zaznaczenie.przelacz,
    zaznaczony: zaznaczenie.zaznaczony,
    wRamce: zaznaczenie.obejmuje,
    wybieraj: zaznaczenie.wybieraj,
    przenies: vi.fn(zaznaczenie.przenies),
    uchwytPod: zaznaczenie.uchwytPod,
    zmienRozmiar: vi.fn(zaznaczenie.zmienRozmiar),
    ruszane: zaznaczenie.ruszane,
    przestanRuszac: zaznaczenie.przestanRuszac,
    wykonaj(listy: MojaZmiana[][]) {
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
  const punkty = punktyKreski(kreski[0] as Kreska);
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
  const { elementy, zaznaczenie } = przygotowane;
  /** Od najniższego. */
  const zaznaczone = () => elementy.wObszarze(WSZYSTKO).map(({ id }) => id).filter(zaznaczenie.zaznaczony);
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
  const { elementy, zmiany, otoczenie, narzedzie } = przygotujZaznaczanie();

  narzedzie.nacisnieto({ x: 1000, y: 0 });
  narzedzie.przesunieto([{ x: 1050, y: 0 }]);
  expect(otoczenie.przenies).not.toHaveBeenCalled();
  narzedzie.przesunieto([{ x: 1060, y: 0 }]);
  expect(otoczenie.przenies).toHaveBeenLastCalledWith({ dx: 60, dy: 0 });
  expect(otoczenie.ruszane()?.zlapane).toMatchObject([{ element: pozioma("dolna", 0) }]);
  narzedzie.przesunieto([{ x: 1000, y: 30 }]); // po ruszeniu próg już się nie liczy
  expect(elementy.znajdz("dolna")?.element).toMatchObject({ x: 0, y: 0 });
  narzedzie.puszczono();

  expect(zmiany).toEqual([[{ operacja: "przesun", id: "dolna", x: 0, y: 30 }]]);
  expect(otoczenie.ruszane()).toBeNull();
});

it("ruch bez punktów, na przykład po naciśnięciu drugiego przycisku myszy, niczego nie zmienia", () => {
  const { zmiany, narzedzie } = przygotujZaznaczanie();

  narzedzie.nacisnieto({ x: 1000, y: 0 });
  narzedzie.przesunieto([]);
  narzedzie.przesunieto([{ x: 2000, y: 0 }]);
  narzedzie.przesunieto([]);
  narzedzie.puszczono();

  expect(zmiany).toEqual([[{ operacja: "przesun", id: "dolna", x: 1000, y: 0 }]]);
});

it("ramka rysuje się od nowa, gdy ruszy się zaznaczony element, a nie po cudzej zmianie obok", () => {
  const { elementy, otoczenie, odswiez } = przygotujZaznaczanie();
  otoczenie.zaznacz(["dolna"]);
  odswiez.mockClear();

  elementy.przyjmij([{ operacja: "dodaj", element: { ...pozioma("cudza", 1000), kolejnosc: 1, wersja: 0 } }]);
  expect(odswiez).not.toHaveBeenCalled();
  otoczenie.wykonaj([[{ operacja: "przesun", id: "dolna", x: 0, y: 500 }]]);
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
    narzedzie.nacisnieto({ x: 3000, y }); // z dala od uchwytów na końcach kreski
    narzedzie.przesunieto([{ x: 4000, y }]);
    narzedzie.puszczono();
  };
  otoczenie.zaznacz(["gorna"]);

  przeciagnij(190);
  expect(zmiany).toEqual([[{ operacja: "przesun", id: "gorna", x: 1000, y: 100 }]]);
  expect(zaznaczone()).toEqual(["gorna"]);
  przeciagnij(200);
  expect(zmiany).toHaveLength(1);
  expect(zaznaczone()).toEqual([]);
});

it("przenoszony element, który ktoś usunie, znika od razu i nic nie wychodzi, a przesunięty zostaje pod wskaźnikiem", () => {
  const { elementy, zmiany, otoczenie, zaznaczone, narzedzie } = przygotujZaznaczanie();
  const zSerwera = { ...pozioma("cudza", 5000), kolejnosc: 1, wersja: 0 };
  elementy.przyjmij([{ operacja: "dodaj", element: zSerwera }]);
  const chwyc = () => {
    narzedzie.nacisnieto({ x: 1000, y: 5000 });
    narzedzie.przesunieto([{ x: 1000, y: 6000 }]);
  };

  chwyc();
  elementy.przyjmij([{ operacja: "zmien", element: { ...zSerwera, y: 5010 } }]);
  expect(otoczenie.ruszane()?.zlapane, "liczy się miejsce, z którego go złapano").toMatchObject([{ element: { y: 5000 } }]);
  narzedzie.przesunieto([{ x: 1000, y: 5000 }]);
  narzedzie.przesunieto([{ x: 1000, y: 6000 }]);
  elementy.przyjmij([{ operacja: "usun", id: "cudza" }]);
  expect(otoczenie.ruszane()?.zlapane).toEqual([]);
  narzedzie.przesunieto([{ x: 1000, y: 7000 }]);
  expect(otoczenie.ruszane()?.zlapane).toEqual([]);
  narzedzie.puszczono();

  expect(zmiany).toEqual([]);
  expect(zaznaczone()).toEqual([]);
});

/** Zaznaczanie nad trzema kreskami od x=0 do x=5000: „a” (y=0), „b” (y=1000) i „c” (y=2000). */
function przygotujTrzy() {
  const przygotowane = przygotuj();
  const { elementy, zaznaczenie } = przygotowane;
  dodaj(elementy, pozioma("a", 0), pozioma("b", 1000), pozioma("c", 2000));
  const narzedzie = zaznaczanie(przygotowane.otoczenie);
  const nacisnij = (x: number, y: number, shift?: true) => narzedzie.nacisnieto({ x, y, shift });
  const ciagnij = (x: number, y: number) => narzedzie.przesunieto([{ x, y }]);
  const kliknij = (y: number, shift?: true) => {
    nacisnij(1000, y, shift);
    narzedzie.puszczono();
  };
  const zaznaczone = () => ["a", "b", "c"].filter(zaznaczenie.zaznaczony);
  return { ...przygotowane, narzedzie, nacisnij, ciagnij, kliknij, zaznaczone };
}

it("ramka zaznacza tylko to, co leży w niej w całości, i liczy to od nowa przy każdym ruchu", () => {
  const { narzedzie, nacisnij, ciagnij, kliknij, zaznaczone, zmiany } = przygotujTrzy();
  kliknij(2000);

  nacisnij(-500, -500);
  expect(zaznaczone(), "samo naciśnięcie nic nie zmienia").toEqual(["c"]);
  ciagnij(5500, 1500);
  expect(zaznaczone()).toEqual(["a", "b"]);
  ciagnij(5015, 1015); // dokładnie do brzegu obrysu
  expect(zaznaczone()).toEqual(["a", "b"]);
  ciagnij(5014, 1500);
  expect(zaznaczone()).toEqual([]);
  ciagnij(5500, 500);
  narzedzie.puszczono();

  expect(zaznaczone()).toEqual(["a"]);
  expect(zmiany).toEqual([]);
});

it("z Shiftem klik i ramka przełączają elementy, a klik w puste nic nie zmienia", () => {
  const { narzedzie, nacisnij, ciagnij, kliknij, zaznaczone, zmiany } = przygotujTrzy();

  kliknij(0);
  kliknij(2000, true);
  expect(zaznaczone()).toEqual(["a", "c"]);
  kliknij(500, true);
  expect(zaznaczone()).toEqual(["a", "c"]);
  kliknij(0, true);
  expect(zaznaczone()).toEqual(["c"]);

  nacisnij(-500, 2100, true);
  ciagnij(5500, 500);
  expect(zaznaczone()).toEqual(["b"]);
  ciagnij(5500, 1500); // „b” znów jest poza ramką, więc wraca do stanu sprzed niej
  expect(zaznaczone()).toEqual([]);
  narzedzie.puszczono();
  expect(zaznaczone()).toEqual([]);

  kliknij(1000);
  nacisnij(1000, 1000, true); // od zaznaczonego elementu też zaczyna się ramka, a nie przesuwanie
  ciagnij(3000, 1100);
  narzedzie.puszczono();
  expect(zaznaczone()).toEqual(["b"]);
  expect(zmiany).toEqual([]);
});

it("złapany jeden z zaznaczonych przesuwa wszystkie jedną listą, a kliknięty zostaje sam dopiero po puszczeniu", () => {
  const { narzedzie, nacisnij, ciagnij, kliknij, zaznaczone, zmiany } = przygotujTrzy();
  kliknij(2000);
  kliknij(0, true);

  nacisnij(1000, 2000);
  ciagnij(1100, 2300);
  narzedzie.puszczono();
  expect(zmiany, "od najniższego, a nie w kolejności klikania").toEqual([
    [{ operacja: "przesun", id: "a", x: 100, y: 300 }, { operacja: "przesun", id: "c", x: 100, y: 2300 }],
  ]);

  nacisnij(1000, 300);
  expect(zaznaczone()).toEqual(["a", "c"]);
  narzedzie.puszczono();
  expect(zaznaczone()).toEqual(["a"]);
});

it("z przenoszonych znika tylko ten, który ktoś usunął, a przerwana ramka nie oddaje usuniętych", () => {
  const { elementy, narzedzie, nacisnij, ciagnij, kliknij, zaznaczone, zaznaczenie, zmiany } = przygotujTrzy();
  kliknij(0);
  kliknij(1000, true);
  nacisnij(1000, 0);
  ciagnij(1100, 0);
  const usun = (id: string) => elementy.wykonaj({ id, zmiany: [{ operacja: "usun", id }] });
  usun("a");
  narzedzie.puszczono();
  expect(zmiany).toEqual([[{ operacja: "przesun", id: "b", x: 100, y: 1000 }]]);

  kliknij(2000, true);
  nacisnij(-500, -500);
  ciagnij(-900, -900);
  expect(zaznaczone()).toEqual([]);
  usun("b");
  zaznaczenie.przerwijWybieranie();
  expect(zaznaczone()).toEqual(["c"]);
});

/**
 * Zaznaczone „a” i „b”: razem 5000×1000, bez grubości linii. Prawy dolny uchwyt stoi w (5085, 1085), czyli 7 px od obrysu.
 */
function przygotujUchwyt() {
  const przygotowane = przygotujTrzy();
  przygotowane.otoczenie.zaznacz(["a", "b"]);
  return przygotowane;
}

it("uchwyt zmienia rozmiar i miejsce zaznaczonych jedną listą, a przeciwległy róg stoi", () => {
  const { elementy, narzedzie, nacisnij, ciagnij, zaznaczone, zmiany, otoczenie } = przygotujUchwyt();

  nacisnij(5085, 1085);
  ciagnij(7585, 2085);
  expect(elementy.znajdz("b")?.element, "przed puszczeniem tylko podgląd").toMatchObject({ y: 1000 });
  narzedzie.puszczono();

  expect(zmiany).toEqual([[
    { operacja: "zmien", element: { ...pozioma("a", 0), przesuniecia: [[7500, 0]] } },
    { operacja: "zmien", element: { ...pozioma("b", 2000), przesuniecia: [[7500, 0]] } },
  ]]);
  expect(zaznaczone()).toEqual(["a", "b"]);
  expect(otoczenie.ruszane()).toBeNull();
});

it("każdy ruch uchwytem liczy się od naciśnięcia, a powrót na start niczego nie zapisuje", () => {
  const { narzedzie, nacisnij, ciagnij, zmiany, zaznaczone } = przygotujUchwyt();

  nacisnij(5085, 1085);
  ciagnij(-9000, -9000);
  ciagnij(5085, 1085);
  narzedzie.puszczono();

  expect(zmiany).toEqual([]);
  expect(zaznaczone()).toEqual(["a", "b"]);
});

it("Shift trzyma proporcje od chwili, gdy zostanie wciśnięty, a na uchwycie nie zaczyna ramki", () => {
  const { narzedzie, nacisnij, otoczenie } = przygotujUchwyt();
  const rowno = () => otoczenie.zmienRozmiar.mock.lastCall![0].rowno;

  nacisnij(5085, 1085, true);
  narzedzie.przesunieto([{ x: 6000, y: 1085 }]);
  expect(rowno()).toBe(false);
  narzedzie.przesunieto([{ x: 6000, y: 1085, shift: true }]);
  expect(rowno()).toBe(true);
});

it("klik w uchwyt nie odznacza, ale zaznacza element, który leży pod nim", () => {
  const { elementy, nacisnij, narzedzie, zaznaczone, zaznaczenie } = przygotujUchwyt();
  const kliknij = () => {
    nacisnij(5085, 1085);
    narzedzie.puszczono();
  };

  kliknij();
  expect(zaznaczone()).toEqual(["a", "b"]);
  dodaj(elementy, kreskaZPunktow("pod", STYL, [{ x: 5085, y: 1085 }]));
  nacisnij(5085, 1085);
  expect(zaznaczone(), "samo naciśnięcie nic nie zmienia").toEqual(["a", "b"]);
  narzedzie.puszczono();
  expect(zaznaczone()).toEqual([]);
  expect(zaznaczenie.zaznaczony("pod")).toBe(true);
});

it("element usunięty w trakcie zmiany rozmiaru znika i nie wraca", () => {
  const { elementy, narzedzie, nacisnij, ciagnij, zmiany, zaznaczone } = przygotujUchwyt();

  nacisnij(5085, 1085);
  ciagnij(7585, 2085);
  elementy.wykonaj({ id: "cudza", zmiany: [{ operacja: "usun", id: "b" }] });
  narzedzie.puszczono();

  expect(zmiany).toMatchObject([[{ operacja: "zmien", element: { id: "a" } }]]);
  expect(zaznaczone()).toEqual(["a"]);
});

it("mówi, w którą stronę ciągnie się uchwyt pod wskaźnikiem, a palcem łapie go z większej odległości", () => {
  const { otoczenie } = przygotujUchwyt();
  const { zlapie } = zaznaczanie(otoczenie);

  expect(zlapie!({ x: 5085, y: 1085 })).toBe("nwse");
  expect(zlapie!({ x: 5085, y: -85 })).toBe("nesw");
  expect(zlapie!({ x: 5085, y: 500 })).toBe("ew");
  expect(zlapie!({ x: 2500, y: 1085 })).toBe("ns");
  expect(zlapie!({ x: 1000, y: 500 })).toBe("element");
  expect(zlapie!({ x: 5250, y: 1250 })).toBeNull();
  expect(zlapie!({ x: 5250, y: 1250, palec: true })).toBe("nwse");
});

/** Zaznaczona strzałka od (0, 0) do (3000, 0), z uchwytami w (-80, 0) i (3080, 0). */
function przygotujStrzalke() {
  const przygotowane = przygotuj();
  const strzalka = strzalkaMiedzy("s", "koniec", STYL, { x: 0, y: 0 }, { x: 3000, y: 0 });
  dodaj(przygotowane.elementy, strzalka);
  przygotowane.zaznaczenie.zaznacz(["s"]);
  return { ...przygotowane, strzalka, narzedzie: zaznaczanie(przygotowane.otoczenie) };
}

it("koniec strzałki zmienia się jedną zmianą po puszczeniu, a powrót na start niczego nie zapisuje", () => {
  const { strzalka, narzedzie, zmiany, zaznaczenie } = przygotujStrzalke();

  narzedzie.nacisnieto({ x: 3080, y: 0 });
  narzedzie.przesunieto([{ x: 3080, y: 1500 }]);
  narzedzie.przesunieto([{ x: 3080, y: 0 }]);
  narzedzie.puszczono();
  expect(zmiany).toEqual([]);

  narzedzie.nacisnieto({ x: 3080, y: 0 });
  narzedzie.przesunieto([{ x: 3080, y: 1500 }]);
  expect(zmiany).toEqual([]);
  narzedzie.puszczono();
  expect(zmiany).toEqual([[{ operacja: "zmien", element: { ...strzalka, dy: 1500 } }]]);
  expect(zaznaczenie.zaznaczony("s")).toBe(true);
});

it("zaznaczona strzałka łapie się tylko za linię i uchwyty, a razem z innym elementem za całą ramkę", () => {
  const { elementy, narzedzie, zaznaczenie } = przygotujStrzalke();
  const zlapie = (x: number, y: number) => narzedzie.zlapie!({ x, y });

  expect(zlapie(3080, 0)).toBe("koniecLinii");
  expect(zlapie(1500, 0)).toBe("element");
  expect(zlapie(1500, 100), "w obrysie, ale obok linii").toBeNull();

  dodaj(elementy, pozioma("k", 2000));
  zaznaczenie.zaznacz(["s", "k"]);
  expect(zlapie(1500, 1000)).toBe("element");
  expect(zlapie(3080, 0)).toBe("element");
});

/** Zaznaczanie nad kwadratem „cel” od (3000, 0) do (5000, 2000) i strzałką „s” przypiętą końcem do środka jego lewego boku. */
function przygotujPrzypieta() {
  const przygotowane = przygotuj();
  const { elementy, otoczenie } = przygotowane;
  const zmiany: MojaZmiana[][] = [];
  const historia = new Historia(elementy, {
    wykonaj(lista) {
      elementy.wykonaj(lista);
      zmiany.push(lista.zmiany);
    },
    poZmianie() {},
  });
  const cel = ksztaltMiedzy("cel", "prostokat", STYL, { x: 3000, y: 0 }, { x: 5000, y: 2000 });
  const strzalka = {
    ...strzalkaMiedzy("s", "koniec", STYL, { x: 0, y: 1000 }, { x: 3000, y: 1000 }, {
      koniec: { element: "cel", x: 0, y: 0.5 },
    }),
    kolejnosc: 2,
    wersja: 1,
  };
  elementy.przyjmij([
    { operacja: "dodaj", element: { ...cel, kolejnosc: 1, wersja: 1 } },
    { operacja: "dodaj", element: strzalka },
  ]);
  const narzedzie = zaznaczanie({ ...otoczenie, wykonaj: (listy) => historia.wykonaj(listy) });
  const ciagnij = (od: Punkt, cel: Punkt) => {
    narzedzie.nacisnieto(od);
    narzedzie.przesunieto([cel]);
  };
  const strzalkaTeraz = () => elementy.znajdz("s")!.element;
  return { ...przygotowane, zmiany, strzalka, narzedzie, ciagnij, historia, strzalkaTeraz };
}

describe("przypięta strzałka", () => {
  it("idzie za przesuwanym celem już w trakcie ruchu, a na serwer idzie samo przesunięcie celu", () => {
    const { zmiany, zaznaczenie, ciagnij, narzedzie, historia, strzalka, strzalkaTeraz } = przygotujPrzypieta();

    ciagnij({ x: 4000, y: 0 }, { x: 4500, y: 300 });
    expect(zaznaczenie.idace()).toMatchObject([{ element: { id: "s", x: 0, y: 1000, dx: 3500, dy: 300 } }]);
    expect(strzalkaTeraz()).toEqual(strzalka);
    narzedzie.puszczono();

    expect(zaznaczenie.idace()).toEqual([]);
    expect(zmiany).toEqual([[{ operacja: "przesun", id: "cel", x: 3500, y: 300 }]]);
    expect(strzalkaTeraz()).toEqual({ ...strzalka, dx: 3500, dy: 300 });
    historia.cofnij();
    expect(strzalkaTeraz()).toEqual(strzalka);
  });

  it("idzie też za celem, który zmienia rozmiar", () => {
    const { zaznaczenie, ciagnij } = przygotujPrzypieta();
    zaznaczenie.zaznacz(["cel"]);

    ciagnij({ x: 5085, y: 2085 }, { x: 5085, y: 4085 });
    expect(zaznaczenie.idace()).toMatchObject([{ element: { dx: 3000, dy: 1000 } }]);
  });

  it("przesunięta bez celu się odpina, a cofnięcie oddaje miejsce i przypięcie", () => {
    const { zmiany, ciagnij, narzedzie, historia, strzalka, strzalkaTeraz } = przygotujPrzypieta();

    ciagnij({ x: 1000, y: 1000 }, { x: 1000, y: 1500 });
    narzedzie.puszczono();
    expect(zmiany).toMatchObject([[{ operacja: "zmien", element: { id: "s", x: 0, y: 1500, dx: 3000, dy: 0 } }]]);
    expect(zmiany[0][0]).not.toHaveProperty("element.przypiecia");

    historia.cofnij();
    expect(strzalkaTeraz()).toEqual(strzalka);
  });

  it.each([
    ["przesunięta", { x: 1000, y: 1000 }],
    ["rozciągnięta uchwytem ramki", { x: 5085, y: 4085 }],
  ])("%s bez celu tam i z powrotem niczego nie zmienia", (_, chwyt) => {
    const { elementy, zmiany, zaznaczenie, ciagnij, narzedzie } = przygotujPrzypieta();
    dodaj(elementy, pozioma("k", 4000));
    zaznaczenie.zaznacz(["s", "k"]);

    ciagnij(chwyt, { x: chwyt.x + 500, y: chwyt.y + 500 });
    expect(zaznaczenie.ruszane()?.rysowane[0].element).not.toHaveProperty("przypiecia");
    narzedzie.przesunieto([chwyt]);
    narzedzie.puszczono();

    expect(zmiany).toEqual([]);
  });

  it("przesunięta razem z celem zostaje przypięta", () => {
    const { zmiany, zaznaczenie, ciagnij, narzedzie, strzalka, strzalkaTeraz } = przygotujPrzypieta();
    zaznaczenie.zaznacz(["cel", "s"]);

    ciagnij({ x: 4000, y: 0 }, { x: 4100, y: 0 });
    expect(zaznaczenie.idace()).toEqual([]);
    narzedzie.puszczono();

    expect(zmiany[0].map(({ operacja }) => operacja)).toEqual(["przesun", "przesun"]);
    expect(strzalkaTeraz()).toEqual({ ...strzalka, x: 100 });
  });

  it("odciągnięty koniec się odpina, a przyciągnięty z powrotem w to samo miejsce niczego nie zmienia", () => {
    const { zmiany, zaznaczenie, ciagnij, narzedzie, strzalkaTeraz } = przygotujPrzypieta();
    zaznaczenie.zaznacz(["s"]);
    const uchwyt = { x: 3080, y: 1000 };

    ciagnij(uchwyt, { x: 2000, y: 1000 });
    expect(zaznaczenie.prowadzonyCel()).toBeUndefined();
    narzedzie.przesunieto([{ x: 3100, y: 1000 }]);
    expect(zaznaczenie.prowadzonyCel()).toBe("cel");
    narzedzie.puszczono();
    expect(zmiany).toEqual([]);

    ciagnij(uchwyt, { x: 2080, y: 1000 });
    narzedzie.puszczono();
    expect(zmiany).toHaveLength(1);
    expect(strzalkaTeraz()).toMatchObject({ dx: 2000, dy: 0 });
    expect(strzalkaTeraz()).not.toHaveProperty("przypiecia");
  });

  it("usunięta przez kogoś w trakcie ciągnięcia końca znika, a po puszczeniu nic nie wychodzi", () => {
    const { elementy, zmiany, zaznaczenie, ciagnij, narzedzie } = przygotujPrzypieta();
    zaznaczenie.zaznacz(["s"]);
    ciagnij({ x: 3080, y: 1000 }, { x: 3080, y: 1200 });
    expect(zaznaczenie.prowadzonyCel()).toBe("cel");

    elementy.przyjmij([{ operacja: "usun", id: "s" }]);
    expect(zaznaczenie.prowadzonyCel()).toBeUndefined();
    narzedzie.przesunieto([{ x: 3080, y: 1400 }]);
    expect(zaznaczenie.prowadzonyCel()).toBeUndefined();
    narzedzie.puszczono();

    expect(zmiany).toEqual([]);
    expect(zaznaczenie.puste()).toBe(true);
  });

  it("w trakcie ruchu celu rysuje się od nowa po cudzej zmianie jej samej, a nie innego elementu", () => {
    const { elementy, odswiez, strzalka, ciagnij } = przygotujPrzypieta();
    ciagnij({ x: 4000, y: 0 }, { x: 4500, y: 300 });
    odswiez.mockClear();

    elementy.przyjmij([{ operacja: "dodaj", element: { ...pozioma("cudza", 9000), kolejnosc: 3, wersja: 2 } }]);
    expect(odswiez).not.toHaveBeenCalled();
    elementy.przyjmij([{ operacja: "zmien", element: { ...strzalka, kolor: "#000000", wersja: 3 } }]);
    expect(odswiez).toHaveBeenCalled();
  });

  it("samo przypięcie końca, który już leży na obrysie, też się zapisuje", () => {
    const { elementy, zmiany, zaznaczenie, otoczenie } = przygotuj();
    dodaj(
      elementy,
      ksztaltMiedzy("cel", "prostokat", STYL, { x: 3000, y: 0 }, { x: 5000, y: 2000 }),
      strzalkaMiedzy("s", "koniec", STYL, { x: 0, y: 1000 }, { x: 3000, y: 1000 }),
    );
    zaznaczenie.zaznacz(["s"]);
    const narzedzie = zaznaczanie(otoczenie);

    narzedzie.nacisnieto({ x: 3080, y: 1000 });
    narzedzie.przesunieto([{ x: 2980, y: 1000 }]);
    narzedzie.przesunieto([{ x: 3080, y: 1000 }]);
    narzedzie.puszczono();

    expect(zmiany).toMatchObject([[{ operacja: "zmien", element: { dx: 3000, przypiecia: { koniec: { element: "cel" } } } }]]);
  });
});
