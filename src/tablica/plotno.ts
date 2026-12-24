/**
 * Płótno tablicy: składa trzy warstwy, elementy, widok i narzędzia. Jedyne wejście do modułu, który nie zna Reacta
 * ani serwera.
 */
import { Elementy, type Zmiana } from "./elementy";
import type { Obrys } from "./geometria";
import { narzedzia, type NazwaNarzedzia } from "./narzedzia";
import { lapka } from "./narzedzia/lapka";
import type { Narzedzie } from "./narzedzia/narzedzie";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";
import type { Styl } from "./rodzaje/kreska";
import { pilnujRozmiaru } from "./rozmiar";
import { narysujKropki } from "./tlo";
import { utworzWarstwe } from "./warstwa";
import { dlugoscNaTablicy, type Widok } from "./widok";
import { sluchajWskaznika } from "./wskaznik";

export interface Plotno {
  /** Wybiera narzędzie i wygląd następnych kresek. Do pierwszego wywołania płótno nie reaguje na wskaźnik. */
  wybierz(narzedzie: NazwaNarzedzia, styl: Styl): void;
  /** Wejście: zmiany, które nie powstały na tym płótnie. */
  przyjmij(zmiany: Zmiana[]): void;
  usun(): void;
}

/** `poZmianie` to wyjście: dostaje zmiany zrobione na tym płótnie, już na nim widoczne. */
export function utworzPlotno(kontener: HTMLElement, poZmianie?: (zmiany: Zmiana[]) => void): Plotno {
  const widok: Widok = { x: 0, y: 0, przyblizenie: 1 };
  const elementy = new Elementy();
  let naZywo: ElementTablicy[] = [];
  let narzedzie: Narzedzie | null = null;

  const warstwaTla = utworzWarstwe(kontener, widok, narysujKropki);
  const warstwaGotowych = utworzWarstwe(kontener, widok, (ctx, obszar) =>
    narysuj(ctx, elementy.wObszarze(obszar), obszar),
  );
  const warstwaNaZywo = utworzWarstwe(kontener, widok, (ctx, obszar) => narysuj(ctx, naZywo, obszar));
  const warstwy = [warstwaTla, warstwaGotowych, warstwaNaZywo];

  const przestanPilnowac = pilnujRozmiaru(kontener, () => warstwy.forEach((warstwa) => warstwa.dopasuj()));
  const wskaznik = sluchajWskaznika(kontener, widok, {
    wybraneNarzedzie: () => narzedzie,
    reka: lapka({ przesunWidok }),
    przerwij: () => pokazNaZywo([]),
    przesunWidok,
  });

  function przesunWidok(dx: number, dy: number) {
    widok.x += dx;
    widok.y += dy;
    warstwaTla.przesun();
    warstwaGotowych.przesun();
    // Pustej warstwy nie przesuwamy, bo kopiowanie pustego obrazu kosztuje tyle samo. Nadąży przy następnym rysowaniu.
    if (naZywo.length > 0) warstwaNaZywo.przesun();
  }

  function pokazNaZywo(elementyNaZywo: ElementTablicy[], zmieniony?: Obrys) {
    naZywo = elementyNaZywo;
    warstwaNaZywo.odswiez(zmieniony);
  }

  function przyjmij(zmiany: Zmiana[]) {
    const { nowe, zmieniony } = elementy.wykonaj(zmiany);
    if (nowe.size > 0) {
      warstwaGotowych.dorysuj((ctx, obszar) =>
        narysuj(ctx, elementy.wObszarze(obszar).filter((element) => nowe.has(element)), obszar),
      );
    }
    if (zmieniony) warstwaGotowych.odswiez(zmieniony);
  }

  return {
    wybierz(nazwa, styl) {
      narzedzie = narzedzia[nazwa]({
        styl,
        dlugoscNaTablicy: (piksele) => dlugoscNaTablicy(widok, piksele),
        trafione: (punkt, promien) => elementy.trafione(punkt, promien),
        pokazNaZywo,
        przesunWidok,
        wykonaj(zmiany) {
          przyjmij(zmiany);
          poZmianie?.(zmiany);
        },
      });
      wskaznik.pokazKursor();
    },
    przyjmij,
    usun() {
      wskaznik.usun();
      przestanPilnowac();
      warstwy.forEach((warstwa) => warstwa.usun());
    },
  };
}

function narysuj(ctx: CanvasRenderingContext2D, elementy: ElementTablicy[], obszar: Obrys) {
  for (const element of elementy) rodzajElementu(element).narysuj(ctx, element, obszar);
}
