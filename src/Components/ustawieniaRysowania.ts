/**
 * Kolor, własny kolor i grubość ołówka, zakreślacza i kształtów, a kształtów także wypełnienie i włączone części,
 * zapamiętane w tej przeglądarce. Czego nie da się odczytać, to dostaje wartość domyślną, a niedostępna pamięć nie
 * przeszkadza w rysowaniu.
 */
import type { Czesci, StylKsztaltu } from "../tablica/rodzaje/ksztalt";
import { GRUBOSCI, KOLORY, STYLE_POCZATKOWE, tenSamKolor, type NazwaStylu } from "./wygladKresek";

const KLUCZ = "kreda.rysowanie";

/** Styl i ostatnie kolory wybrane w nim spoza palety. Pola wypełnienia mają tylko kształty. */
export type Ustawienia = StylKsztaltu & { wlasnyKolor?: string; wlasnyKolorWypelnienia?: string };

/** Ustawienia z częściami włączonymi jak w `czesci`. Wyłączona zachowuje swój kolor. */
export function zCzesciami(ustawienia: Ustawienia, { kolor, wypelnienie }: Czesci): Ustawienia {
  return {
    ...ustawienia,
    kolor: kolor ?? ustawienia.kolor,
    bezObrysu: !kolor,
    kolorWypelnienia: wypelnienie ?? ustawienia.kolorWypelnienia,
    wypelniony: Boolean(wypelnienie),
  };
}

type Style = Record<NazwaStylu, Ustawienia>;
type ZapisStylu = Partial<Record<keyof Ustawienia, unknown>>;
type Zapis = Partial<Record<NazwaStylu, ZapisStylu | null>> | null;

export function odczytajStyle(): Style {
  const zapis = odczytajZapis();
  return { olowek: styl("olowek", zapis), zakreslacz: styl("zakreslacz", zapis), ksztalty: styl("ksztalty", zapis) };
}

export function zapiszStyle({ olowek, zakreslacz, ksztalty }: Style) {
  // Kryciem nie da się sterować, więc go nie zapisujemy.
  const bezKrycia = (ustawienia: Ustawienia) => ({ ...ustawienia, krycie: undefined });
  const zapis = { olowek: bezKrycia(olowek), zakreslacz: bezKrycia(zakreslacz), ksztalty: bezKrycia(ksztalty) };
  try {
    localStorage.setItem(KLUCZ, JSON.stringify(zapis));
  } catch {
    // Pełna albo wyłączona pamięć: ustawienia zostają do wyjścia z tablicy.
  }
}

function odczytajZapis(): Zapis {
  try {
    return JSON.parse(localStorage.getItem(KLUCZ) ?? "null") as Zapis;
  } catch {
    return null;
  }
}

function styl(nazwa: NazwaStylu, zapis: Zapis): Ustawienia {
  const domyslny = STYLE_POCZATKOWE[nazwa];
  const zapisany = zapis?.[nazwa] ?? {};
  const { kolor, wlasnyKolor, grubosc } = zapisany;
  const odczytanyKolor = jestKolorem(kolor) ? kolor : domyslny.kolor;
  // Starszy zapis nie ma własnego koloru: jest nim wtedy bieżący, o ile nie pochodzi z palety.
  const zPalety = KOLORY[nazwa].some((probka) => tenSamKolor(probka.kolor, odczytanyKolor));
  const odczytany: Ustawienia = {
    ...domyslny,
    kolor: odczytanyKolor,
    wlasnyKolor: jestKolorem(wlasnyKolor) ? wlasnyKolor : zPalety ? undefined : odczytanyKolor,
    grubosc: typeof grubosc === "number" && naSuwaku(nazwa, grubosc) ? grubosc : domyslny.grubosc,
  };
  return nazwa === "ksztalty" ? zWypelnieniem(odczytany, zapisany) : odczytany;
}

function zWypelnieniem(ustawienia: Ustawienia, zapisany: ZapisStylu): Ustawienia {
  const { kolorWypelnienia, wlasnyKolorWypelnienia, wypelniony, bezObrysu } = zapisany;
  return {
    ...ustawienia,
    kolorWypelnienia: jestKolorem(kolorWypelnienia) ? kolorWypelnienia : ustawienia.kolorWypelnienia,
    wlasnyKolorWypelnienia: jestKolorem(wlasnyKolorWypelnienia) ? wlasnyKolorWypelnienia : undefined,
    wypelniony: wypelniony === true,
    // Bez obu części kształtu nie byłoby widać.
    bezObrysu: bezObrysu === true && wypelniony === true,
  };
}

function jestKolorem(wartosc: unknown): wartosc is string {
  return typeof wartosc === "string" && /^#[0-9a-f]{6}$/i.test(wartosc);
}

function naSuwaku(nazwa: NazwaStylu, grubosc: number) {
  const { min, max, krok } = GRUBOSCI[nazwa];
  const jednostki = grubosc / 10;
  return jednostki >= min && jednostki <= max && Number.isInteger((jednostki - min) / krok);
}
