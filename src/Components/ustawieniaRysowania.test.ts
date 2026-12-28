/** Odczyt i zapis ustawień rysowania: brakujące, uszkodzone i niedostępne dane. */
import { afterEach, expect, test, vi } from "vitest";
import { odczytajStyle, zapiszStyle } from "./ustawieniaRysowania";
import { STYLE_POCZATKOWE } from "./wygladKresek";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

const zapisane = (tresc: string) => {
  localStorage.setItem("kreda.rysowanie", tresc);
  return odczytajStyle();
};

test("zapisane ustawienia wracają, a krycie zawsze pochodzi z kodu", () => {
  const style = {
    olowek: { kolor: "#000000", wlasnyKolor: "#7a3cff", grubosc: 80, krycie: 100 },
    zakreslacz: { kolor: "#008080", wlasnyKolor: "#008080", grubosc: 320, krycie: 40 },
    ksztalty: {
      kolor: "#ff0000", grubosc: 100, krycie: 100, bezObrysu: true,
      wypelniony: true, kolorWypelnienia: "#123456", wlasnyKolorWypelnienia: "#123456",
    },
  };
  zapiszStyle(style);
  expect(odczytajStyle()).toEqual(style);
  expect(zapisane('{"olowek": {"krycie": 5}}').olowek.krycie).toBe(100);
});

test.each(["{to nie jest JSON", "null", "7", '"tekst"', "[]", '{"olowek": null}'])("%s daje domyślne", (tresc) => {
  expect(zapisane(tresc)).toEqual(STYLE_POCZATKOWE);
});

test("złe pole dostaje wartość domyślną, a dobre zostaje", () => {
  const { olowek, zakreslacz } = zapisane(
    '{"olowek": {"kolor": "red", "grubosc": 80}, "zakreslacz": {"kolor": "#ABCDEF", "grubosc": 210}}',
  );
  expect(olowek).toEqual({ ...STYLE_POCZATKOWE.olowek, grubosc: 80 });
  expect(zakreslacz).toEqual({ ...STYLE_POCZATKOWE.zakreslacz, kolor: "#ABCDEF", wlasnyKolor: "#ABCDEF" });
});

test("zapis kształtów bez obrysu i bez wypełnienia czytamy jako sam obrys", () => {
  const { ksztalty } = zapisane('{"ksztalty": {"bezObrysu": true, "wypelniony": false}}');
  expect(ksztalty).toEqual(STYLE_POCZATKOWE.ksztalty);
});

test("starszy zapis bez kształtów daje im styl domyślny i nie rusza ołówka", () => {
  const { olowek, ksztalty } = zapisane('{"olowek": {"kolor": "#ff0000", "grubosc": 80}}');
  expect(olowek).toEqual({ ...STYLE_POCZATKOWE.olowek, kolor: "#ff0000", grubosc: 80 });
  expect(ksztalty).toEqual(STYLE_POCZATKOWE.ksztalty);
});

test("w starszym zapisie własnym kolorem jest tylko bieżący spoza palety", () => {
  const { olowek, zakreslacz } = zapisane('{"olowek": {"kolor": "#00aa88"}, "zakreslacz": {"kolor": "#FF4081"}}');
  expect(olowek.wlasnyKolor).toBe("#00aa88");
  expect(zakreslacz.wlasnyKolor).toBeUndefined();
});

test("zły własny kolor jest pomijany, a reszta zostaje", () => {
  const { olowek } = zapisane('{"olowek": {"kolor": "#000000", "wlasnyKolor": "red", "grubosc": 80}}');
  expect(olowek).toEqual({ ...STYLE_POCZATKOWE.olowek, grubosc: 80 });
});

test.each([0, 5, 35, 210, "80", null])("grubość ołówka %s jest spoza suwaka", (grubosc) => {
  expect(zapisane(JSON.stringify({ olowek: { grubosc } })).olowek.grubosc).toBe(STYLE_POCZATKOWE.olowek.grubosc);
});

test("niedostępna pamięć daje domyślne i nie przerywa zapisu", () => {
  const odmowa = () => {
    throw new DOMException("odmowa", "SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(odmowa);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(odmowa);
  expect(odczytajStyle()).toEqual(STYLE_POCZATKOWE);
  expect(() => zapiszStyle(STYLE_POCZATKOWE)).not.toThrow();
});
