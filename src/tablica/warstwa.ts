/**
 * Warstwa: jedno płótno wielkości kontenera, w rozdzielczości ekranu. Rysuje się tylko na prośbę, a od nowa najwyżej
 * raz na klatkę.
 */
import { suma, type Obrys } from "./geometria";
import { obszarNaEkranie, obszarNaTablicy, ustawWidok, type Widok } from "./widok";

/** Dostaje płótno ustawione na współrzędne tablicy i jej obszar, poza którym nic nie będzie widać. */
type Rysowanie = (ctx: CanvasRenderingContext2D, obszar: Obrys) => void;

export interface Warstwa {
  /** Prosi o narysowanie od nowa podanego obszaru tablicy, a bez niego całej warstwy, w najbliższej klatce. */
  odswiez(obszar?: Obrys): void;
  /**
   * Rysuje od razu nad tym, co już jest. Gdy ten sam obszar czeka na odświeżenie, niczego to nie psuje: odświeżenie
   * najpierw go wyczyści.
   */
  dorysuj(rysowanie: Rysowanie): void;
  /** Dopasowuje płótno do kontenera i gęstości ekranu. */
  dopasuj(): void;
  usun(): void;
}

/** `narysuj` wypełnia obszar, gdy warstwa rysuje się od nowa. */
export function utworzWarstwe(kontener: HTMLElement, widok: Widok, narysuj: Rysowanie): Warstwa {
  const plotno = document.createElement("canvas");
  const ctx = plotno.getContext("2d")!;
  kontener.append(plotno);
  let klatka: number | null = null;
  let doOdswiezenia: Obrys | null = null; // w pikselach płótna

  function calePlotno(): Obrys {
    return { x0: 0, y0: 0, x1: plotno.width, y1: plotno.height };
  }

  function rysujNaTablicy(rysowanie: Rysowanie, piksele: Obrys) {
    ctx.save();
    ustawWidok(ctx, widok, devicePixelRatio);
    rysowanie(ctx, obszarNaTablicy(widok, devicePixelRatio, piksele));
    ctx.restore();
  }

  function narysujOdNowa(piksele: Obrys) {
    const { x0, y0, x1, y1 } = piksele;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.clip();
    ctx.clearRect(x0, y0, x1 - x0, y1 - y0);
    rysujNaTablicy(narysuj, piksele);
    ctx.restore();
  }

  return {
    odswiez(obszar) {
      const piksele = obszar ? obszarNaEkranie(widok, devicePixelRatio, obszar) : calePlotno();
      doOdswiezenia = doOdswiezenia ? suma(doOdswiezenia, piksele) : piksele;
      klatka ??= requestAnimationFrame(() => {
        if (doOdswiezenia) narysujOdNowa(doOdswiezenia);
        klatka = null;
        doOdswiezenia = null;
      });
    },
    dorysuj(rysowanie) {
      rysujNaTablicy(rysowanie, calePlotno());
    },
    dopasuj() {
      plotno.width = Math.round(kontener.clientWidth * devicePixelRatio);
      plotno.height = Math.round(kontener.clientHeight * devicePixelRatio);
      narysujOdNowa(calePlotno()); // zmiana wymiarów czyści płótno, więc czekanie na klatkę dałoby mignięcie
    },
    usun() {
      if (klatka !== null) cancelAnimationFrame(klatka);
      plotno.remove();
    },
  };
}
