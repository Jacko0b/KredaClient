/**
 * Kolor i grubość ołówka i zakreślacza zapamiętane w tej przeglądarce. Czego nie da się odczytać, to dostaje wartość
 * domyślną, a niedostępna pamięć nie przeszkadza w rysowaniu.
 */
import type { NarzedzieRysowania } from "../tablica/narzedzia";
import type { Styl } from "../tablica/rodzaje/kreska";
import { GRUBOSCI, STYLE_POCZATKOWE } from "./wygladKresek";

const KLUCZ = "kreda.rysowanie";

type Style = Record<NarzedzieRysowania, Styl>;
type Zapis = Partial<Record<NarzedzieRysowania, { kolor?: unknown; grubosc?: unknown } | null>> | null;

export function odczytajStyle(): Style {
  const zapis = odczytajZapis();
  return { olowek: styl("olowek", zapis), zakreslacz: styl("zakreslacz", zapis) };
}

export function zapiszStyle({ olowek, zakreslacz }: Style) {
  // Krycie należy do narzędzia, a nie do ustawień, więc go nie zapisujemy.
  const bezKrycia = ({ kolor, grubosc }: Styl) => ({ kolor, grubosc });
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

function styl(narzedzie: NarzedzieRysowania, zapis: Zapis): Styl {
  const domyslny = STYLE_POCZATKOWE[narzedzie];
  const { kolor, grubosc } = zapis?.[narzedzie] ?? {};
  return {
    ...domyslny,
    kolor: typeof kolor === "string" && /^#[0-9a-f]{6}$/i.test(kolor) ? kolor : domyslny.kolor,
    grubosc: typeof grubosc === "number" && naSuwaku(narzedzie, grubosc) ? grubosc : domyslny.grubosc,
  };
}

function naSuwaku(narzedzie: NarzedzieRysowania, grubosc: number) {
  const { min, max, krok } = GRUBOSCI[narzedzie];
  const jednostki = grubosc / 10;
  return jednostki >= min && jednostki <= max && Number.isInteger((jednostki - min) / krok);
}
