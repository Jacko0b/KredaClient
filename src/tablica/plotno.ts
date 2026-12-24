/**
 * Płótno tablicy: składa trzy warstwy, elementy, widok i narzędzia. Jedyne wejście do modułu, który nie zna Reacta
 * ani serwera.
 */
import { Elementy, type Zmiana } from "./elementy";
import type { Obrys, Punkt } from "./geometria";
import { narzedzia, type NazwaNarzedzia } from "./narzedzia";
import { lapka } from "./narzedzia/lapka";
import type { Narzedzie } from "./narzedzia/narzedzie";
import { rodzajElementu, type ElementTablicy } from "./rodzaje";
import type { Styl } from "./rodzaje/kreska";
import { pilnujRozmiaru } from "./rozmiar";
import { narysujKropki } from "./tlo";
import { utworzWarstwe } from "./warstwa";
import { dlugoscNaTablicy, nastepnyProg, procent, przybliz, type Widok } from "./widok";
import { sluchajWskaznika } from "./wskaznik";

export interface Plotno {
  /** Wybiera narzędzie i wygląd następnych kresek. Do pierwszego wywołania płótno nie reaguje na wskaźnik. */
  wybierz(narzedzie: NazwaNarzedzia, styl: Styl): void;
  /** Wejście: zmiany, które nie powstały na tym płótnie. */
  przyjmij(zmiany: Zmiana[]): void;
  /** Przybliża (1) albo oddala (-1) do następnego progu, względem środka. W trakcie ruchu wskaźnikiem nic nie robi. */
  przyblizKrokiem(kierunek: 1 | -1): void;
  usun(): void;
}

export interface Sluchacze {
  /** Wyjście: zmiany zrobione na tym płótnie, już na nim widoczne. */
  poZmianie?(zmiany: Zmiana[]): void;
  /** Nowe przybliżenie w procentach. Na początku jest 100. */
  poProcencie?(procent: number): void;
}

export function utworzPlotno(kontener: HTMLElement, { poZmianie, poProcencie }: Sluchacze = {}): Plotno {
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
    przyblizDo,
  });

  function przesunWidok(dx: number, dy: number) {
    widok.x += dx;
    widok.y += dy;
    nadazZaWidokiem();
  }

  function przyblizDo(przyblizenie: number, naEkranie: Punkt) {
    const poprzedni = procent(widok);
    if (!przybliz(widok, przyblizenie, naEkranie)) return;
    nadazZaWidokiem();
    if (procent(widok) !== poprzedni) poProcencie?.(procent(widok));
  }

  function nadazZaWidokiem() {
    warstwaTla.nadaz();
    warstwaGotowych.nadaz();
    // Pustej warstwy nie ruszamy, bo kopiowanie pustego obrazu kosztuje tyle samo. Nadąży przy następnym rysowaniu.
    if (naZywo.length > 0) warstwaNaZywo.nadaz();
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
    przyblizKrokiem(kierunek) {
      const prog = nastepnyProg(procent(widok), kierunek);
      if (prog === undefined || wskaznik.trwaRuch()) return;
      przyblizDo(prog / 100, { x: kontener.clientWidth / 2, y: kontener.clientHeight / 2 });
    },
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
