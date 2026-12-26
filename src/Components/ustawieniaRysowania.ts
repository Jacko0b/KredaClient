/**
 * Kolor, własny kolor i grubość ołówka i zakreślacza zapamiętane w tej przeglądarce. Czego nie da się odczytać, to
 * dostaje wartość domyślną, a niedostępna pamięć nie przeszkadza w rysowaniu.
 */
import type { NarzedzieRysowania } from "../tablica/narzedzia";
import type { Styl } from "../tablica/rodzaje/kreska";
import { GRUBOSCI, KOLORY, STYLE_POCZATKOWE, tenSamKolor } from "./wygladKresek";

const KLUCZ = "kreda.rysowanie";

/** Styl narzędzia i ostatni kolor wybrany w nim spoza palety. */
export type Ustawienia = Styl & { wlasnyKolor?: string };

type Style = Record<NarzedzieRysowania, Ustawienia>;
type ZapisNarzedzia = { kolor?: unknown; wlasnyKolor?: unknown; grubosc?: unknown };
type Zapis = Partial<Record<NarzedzieRysowania, ZapisNarzedzia | null>> | null;

export function odczytajStyle(): Style {
  const zapis = odczytajZapis();
  return { olowek: styl("olowek", zapis), zakreslacz: styl("zakreslacz", zapis) };
}

export function zapiszStyle({ olowek, zakreslacz }: Style) {
  // Krycie należy do narzędzia, a nie do ustawień, więc go nie zapisujemy.
  const bezKrycia = ({ kolor, wlasnyKolor, grubosc }: Ustawienia) => ({ kolor, wlasnyKolor, grubosc });
  try {
    localStorage.setItem(KLUCZ, JSON.stringify({ olowek: bezKrycia(olowek), zakreslacz: bezKrycia(zakreslacz) }));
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

function styl(narzedzie: NarzedzieRysowania, zapis: Zapis): Ustawienia {
  const domyslny = STYLE_POCZATKOWE[narzedzie];
  const { kolor, wlasnyKolor, grubosc } = zapis?.[narzedzie] ?? {};
  const odczytanyKolor = jestKolorem(kolor) ? kolor : domyslny.kolor;
  // Starszy zapis nie ma własnego koloru: jest nim wtedy bieżący, o ile nie pochodzi z palety.
  const zPalety = KOLORY[narzedzie].some((probka) => tenSamKolor(probka.kolor, odczytanyKolor));
  return {
    ...domyslny,
    kolor: odczytanyKolor,
    wlasnyKolor: jestKolorem(wlasnyKolor) ? wlasnyKolor : zPalety ? undefined : odczytanyKolor,
    grubosc: typeof grubosc === "number" && naSuwaku(narzedzie, grubosc) ? grubosc : domyslny.grubosc,
  };
}

function jestKolorem(wartosc: unknown): wartosc is string {
  return typeof wartosc === "string" && /^#[0-9a-f]{6}$/i.test(wartosc);
}

function naSuwaku(narzedzie: NarzedzieRysowania, grubosc: number) {
  const { min, max, krok } = GRUBOSCI[narzedzie];
  const jednostki = grubosc / 10;
  return jednostki >= min && jednostki <= max && Number.isInteger((jednostki - min) / krok);
}
