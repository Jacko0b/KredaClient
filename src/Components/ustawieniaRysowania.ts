/**
 * Kolor, własny kolor i grubość ołówka, zakreślacza i kształtów zapamiętane w tej przeglądarce. Czego nie da się odczytać,
 * to dostaje wartość domyślną, a niedostępna pamięć nie przeszkadza w rysowaniu.
 */
import type { Styl } from "../tablica/rodzaje/styl";
import { GRUBOSCI, KOLORY, STYLE_POCZATKOWE, tenSamKolor, type NazwaStylu } from "./wygladKresek";

const KLUCZ = "kreda.rysowanie";

/** Styl i ostatni kolor wybrany w nim spoza palety. */
export type Ustawienia = Styl & { wlasnyKolor?: string };

type Style = Record<NazwaStylu, Ustawienia>;
type ZapisStylu = { kolor?: unknown; wlasnyKolor?: unknown; grubosc?: unknown };
type Zapis = Partial<Record<NazwaStylu, ZapisStylu | null>> | null;

export function odczytajStyle(): Style {
  const zapis = odczytajZapis();
  return { olowek: styl("olowek", zapis), zakreslacz: styl("zakreslacz", zapis), ksztalty: styl("ksztalty", zapis) };
}

export function zapiszStyle({ olowek, zakreslacz, ksztalty }: Style) {
  // Kryciem nie da się sterować, więc go nie zapisujemy.
  const bezKrycia = ({ kolor, wlasnyKolor, grubosc }: Ustawienia) => ({ kolor, wlasnyKolor, grubosc });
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
  const { kolor, wlasnyKolor, grubosc } = zapis?.[nazwa] ?? {};
  const odczytanyKolor = jestKolorem(kolor) ? kolor : domyslny.kolor;
  // Starszy zapis nie ma własnego koloru: jest nim wtedy bieżący, o ile nie pochodzi z palety.
  const zPalety = KOLORY[nazwa].some((probka) => tenSamKolor(probka.kolor, odczytanyKolor));
  return {
    ...domyslny,
    kolor: odczytanyKolor,
    wlasnyKolor: jestKolorem(wlasnyKolor) ? wlasnyKolor : zPalety ? undefined : odczytanyKolor,
    grubosc: typeof grubosc === "number" && naSuwaku(nazwa, grubosc) ? grubosc : domyslny.grubosc,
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
