/** Testy kursorów na żywo: tempo wysyłania, czyje kursory widać i kiedy znikają. */
import { describe, expect, it, vi } from "vitest";
import { gniazdo, minelo, przygotujRozmowe, rozmowa, utrataSieci, zacznij } from "./rozmowa.atrapa";

przygotujRozmowe();

const wyslaneKursory = () => gniazdo().wyslane.filter(({ typ }) => typ === "kursor");

/** Kuba w karcie 2 ma na tablicy Olę w kartach 1 i 3. Zwraca widoczne cudze kursory. */
function wejdz() {
  const { kursory } = zacznij();
  gniazdo().wpusc();
  return kursory;
}

const ruch = (karta: number, x = 1) => gniazdo().odbierz({ typ: "kursor", karta, x, y: 2 });

describe("cudze kursory", () => {
  it("pokazuje kursor z nickiem i kolorem karty z listy osób", () => {
    const kursory = wejdz();
    ruch(1, 5);
    expect([...kursory.values()]).toEqual([{ karta: 1, x: 5, y: 2, nick: "ola", kolor: 0 }]);
  });

  it("chowa kursor 10 sekund po ostatnim ruchu", async () => {
    const kursory = wejdz();
    ruch(1);
    await minelo(9000);
    ruch(1);
    await minelo(9999);
    expect(kursory.has(1)).toBe(true);
    await minelo(1);
    expect(kursory.size).toBe(0);
  });

  it("chowa kursor karty, której nie ma już na liście", () => {
    const kursory = wejdz();
    ruch(1);
    ruch(3);
    gniazdo().odbierz({ typ: "osoby", ty: 2, osoby: [{ karta: 3, konto: 1, nick: "ola", kolor: 0 }] });
    expect([...kursory.keys()]).toEqual([3]);
    ruch(1);
    expect([...kursory.keys()]).toEqual([3]);
  });

  it("chowa wszystkie po utracie połączenia", () => {
    const kursory = wejdz();
    ruch(1);
    utrataSieci();
    expect(kursory.size).toBe(0);
  });

  it("nie pokazuje kursora mojej drugiej karty", () => {
    const kursory = wejdz();
    const kuba = { konto: 2, nick: "kuba", kolor: 1 };
    gniazdo().odbierz({
      typ: "osoby",
      ty: 2,
      osoby: [
        { karta: 1, konto: 1, nick: "ola", kolor: 0 },
        { karta: 2, ...kuba },
        { karta: 3, ...kuba },
      ],
    });
    ruch(3);
    ruch(1);
    // Kursor Oli dowodzi, że rozmowa trwa, więc brak mojej karty 3 coś znaczy.
    expect([...kursory.keys()]).toEqual([1]);
  });
});

describe("mój kursor", () => {
  it("idzie najwyżej co 100 ms i zawsze z ostatnim miejscem", async () => {
    vi.spyOn(performance, "now").mockImplementation(() => Date.now());
    wejdz();
    rozmowa.wskaz({ x: 1, y: 1 });
    rozmowa.wskaz({ x: 2, y: 2 });
    rozmowa.wskaz({ x: 3, y: 3 });
    await minelo(99);
    expect(wyslaneKursory()).toEqual([{ typ: "kursor", x: 1, y: 1 }]);
    await minelo(1);
    expect(wyslaneKursory()).toEqual([
      { typ: "kursor", x: 1, y: 1 },
      { typ: "kursor", x: 3, y: 3 },
    ]);
  });

  it("nie powtarza miejsca, które już poszło", async () => {
    vi.spyOn(performance, "now").mockImplementation(() => Date.now());
    wejdz();
    rozmowa.wskaz({ x: 1, y: 1 });
    await minelo(200);
    rozmowa.wskaz({ x: 1, y: 1 });
    await minelo(200);
    expect(wyslaneKursory()).toHaveLength(1);
  });
});
