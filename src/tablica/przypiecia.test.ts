/** Testy przypięć: do czego i skąd koniec się przyciąga, jak idzie za celem i co zostaje z przypięcia bez niego. */
import { describe, expect, it } from "vitest";
import type { Punkt } from "./geometria";
import { dociagniety, przyciagniety, zInnymiCelami, zZachowanymi } from "./przypiecia";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";
import { kreskaZPunktow } from "./rodzaje/kreska";
import { ksztaltMiedzy } from "./rodzaje/ksztalt";
import { strzalkaMiedzy, type Strzalka } from "./rodzaje/strzalka";

const STYL = { kolor: "#000000", grubosc: 40, krycie: 100 };
const DALEKO = { x: -9000, y: -9000 };

const prostokat = (id: string, x: number, bok = 1000) =>
  ksztaltMiedzy(id, "prostokat", STYL, { x, y: 0 }, { x: x + bok, y: bok });

/** Elementy podane od najniższego, a zasięg 100 liczy się od brzegu linii o połowie grubości 20. */
function przyciagnij(punkt: Punkt, elementy: ElementTablicy[], drugiKoniec = DALEKO) {
  const trafione = (gdzie: Punkt, promien: number) =>
    elementy.filter((element) => rodzajElementu(element).trafiony(element, gdzie, promien));
  return przyciagniety(punkt, drugiKoniec, { trafione, zasieg: 100, najmniejszy: 80 });
}

describe("przyciąganie", () => {
  it.each([
    ["z zewnątrz", { x: -120, y: 250 }, { x: 0, y: 250 }],
    ["od środka", { x: 120, y: 250 }, { x: 0, y: 250 }],
    ["do rogu", { x: -50, y: -50 }, { x: 0, y: 0 }],
  ])("%s ląduje na środku linii", (_, punkt, naObrysie) => {
    expect(przyciagnij(punkt, [prostokat("a", 0)])).toEqual({
      punkt: naObrysie,
      przypiecie: { element: "a", x: naObrysie.x / 1000, y: naObrysie.y / 1000 },
    });
  });

  it("poza zasięgiem i przy elemencie, który nie jest celem, koniec jest wolny", () => {
    const punkt = { x: -121, y: 250 };
    expect(przyciagnij(punkt, [prostokat("a", 0), kreskaZPunktow("k", STYL, [punkt])])).toEqual({ punkt });
  });

  it.each(["prostokat", "kolo"] as const)("w środku wypełnionego kształtu (%s) koniec jest wolny, a przy linii się przypina", (figura) => {
    const wypelniony = { ...ksztaltMiedzy("a", figura, STYL, { x: 0, y: 0 }, { x: 1000, y: 1000 }), wypelnienie: "#99b3ff" };

    expect(przyciagnij({ x: 500, y: 500 }, [wypelniony])).toEqual({ punkt: { x: 500, y: 500 } });
    expect(przyciagnij({ x: 121, y: 500 }, [wypelniony])).toEqual({ punkt: { x: 121, y: 500 } });
    expect(przyciagnij({ x: 119, y: 500 }, [wypelniony])).toMatchObject({ punkt: { x: 0, y: 500 }, przypiecie: { element: "a" } });
  });

  it("przy kształcie bez obrysu zasięg liczy się od jego wąskiego brzegu", () => {
    const bezObrysu = { ...prostokat("a", 0), kolor: undefined, wypelnienie: "#99b3ff" };

    expect(przyciagnij({ x: -106, y: 500 }, [bezObrysu]).przypiecie).toBeUndefined();
    expect(przyciagnij({ x: -105, y: 500 }, [bezObrysu]).przypiecie).toBeDefined();
  });

  it("wygrywa bliższy obrys, a z równie bliskich ten, który leży wyżej", () => {
    const [lewy, prawy] = [prostokat("lewy", 0), prostokat("prawy", 1100)];
    const cel = (x: number, elementy: ElementTablicy[]) => przyciagnij({ x, y: 500 }, elementy).przypiecie?.element;

    expect(cel(1040, [lewy, prawy])).toBe("lewy");
    expect(cel(1060, [prawy, lewy])).toBe("prawy");
    expect(cel(1050, [lewy, prawy])).toBe("prawy");
    expect(cel(1050, [prawy, lewy])).toBe("lewy");
  });

  it("nie przyciąga bliżej drugiego końca niż najmniejsza długość", () => {
    const punkt = { x: -50, y: 500 };
    expect(przyciagnij(punkt, [prostokat("a", 0)], { x: -79, y: 500 })).toEqual({ punkt });
    expect(przyciagnij(punkt, [prostokat("a", 0)], { x: -80, y: 500 }).przypiecie).toBeDefined();
  });
});

/** Początek na lewym boku elementu „a”, a koniec na dole elementu „b”. */
const obustronna = strzalkaMiedzy("s", "koniec", STYL, { x: 0, y: 500 }, { x: 2333, y: 1000 }, {
  poczatek: { element: "a", x: 0, y: 0.5 },
  koniec: { element: "b", x: 1 / 3, y: 1 },
});

describe("strzałka za celami", () => {
  it("każdy koniec idzie za swoim celem w zaokrąglone miejsce", () => {
    const cele: Record<string, ElementTablicy> = { a: prostokat("a", 100), b: prostokat("b", 2000, 500) };

    expect(dociagniety(obustronna, (id) => cele[id])).toEqual({ ...obustronna, x: 100, y: 500, dx: 2067, dy: 0 });
  });

  it("koniec nieznanego celu stoi z przypięciem", () => {
    expect(dociagniety(obustronna, () => undefined)).toBe(obustronna);
  });

  it("gdy cel wrócił, przypięty zostaje tylko koniec, który leży na swoim miejscu", () => {
    const cele: Record<string, ElementTablicy> = { a: prostokat("a", 100), b: prostokat("b", 2000) };

    expect(dociagniety(obustronna, (id) => cele[id], () => true)).toEqual({
      ...obustronna, przypiecia: { koniec: obustronna.przypiecia!.koniec },
    });
  });
});

it("wolny koniec zachowuje tylko dawne przypięcie do wskazanego celu", () => {
  const { przypiecia, ...wolna } = obustronna;

  expect(zZachowanymi(wolna, obustronna, (cel) => cel === "a")).toEqual({
    ...wolna, przypiecia: { poczatek: przypiecia!.poczatek },
  });
  expect(zZachowanymi(wolna, obustronna, () => false)).toBe(wolna);
});

it("z innymi celami końce stoją, a ten bez nowego celu jest wolny", () => {
  const kopia = zInnymiCelami(obustronna, (cel) => (cel === "b" ? "kopia b" : undefined)) as Strzalka;

  expect(kopia).toEqual({ ...obustronna, przypiecia: { koniec: { element: "kopia b", x: 1 / 3, y: 1 } } });
});
