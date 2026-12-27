/**
 * Warstwa: obraz wielkości kontenera, w rozdzielczości ekranu. Rysuje się tylko na prośbę, a od nowa najwyżej
 * raz na klatkę. Po przesunięciu widoku przesuwa gotowy obraz i rysuje tylko to, co się odsłoniło, a po zmianie
 * przybliżenia rysuje wszystko od nowa.
 */
import { czescWspolna, pusty, suma, WSZYSTKO, type Obrys } from "./geometria";
import {
  obszarNaEkranie,
  obszarNaTablicy,
  przesuniecieObrazu,
  ukladWidoku,
  ustawWidok,
  type Uklad,
  type Widok,
} from "./widok";

/**
 * Dostaje płótno ustawione na współrzędne tablicy i jej obszar, poza którym nic nie będzie widać. `uklad` to to samo
 * ustawienie w pełnej dokładności, której płótno nie zachowuje.
 */
type Rysowanie = (ctx: CanvasRenderingContext2D, obszar: Obrys, uklad: Uklad) => void;

export interface Warstwa {
  /** Prosi o narysowanie od nowa podanego obszaru tablicy, a bez niego całej warstwy, w najbliższej klatce. */
  odswiez(obszar?: Obrys): void;
  /** Prosi o nadążenie za zmienionym widokiem w najbliższej klatce. */
  nadaz(): void;
  /**
   * Rysuje od razu nad tym, co już jest. Gdy ten sam obszar czeka na odświeżenie, niczego to nie psuje: odświeżenie
   * najpierw go wyczyści.
   */
  dorysuj(rysowanie: Rysowanie): void;
  /** Pokazuje albo chowa całą warstwę. Na początku ją widać. */
  pokaz(widoczna: boolean): void;
  /** Dopasowuje płótno do kontenera i gęstości ekranu. */
  dopasuj(): void;
  usun(): void;
}

/** `narysuj` wypełnia obszar, gdy warstwa rysuje się od nowa. */
export function utworzWarstwe(kontener: HTMLElement, widok: Widok, narysuj: Rysowanie): Warstwa {
  let plotno = document.createElement("canvas");
  let ctx = plotno.getContext("2d")!;
  // Przesunięty obraz powstaje tutaj, a potem płótna zamieniają się rolami. Rysowanie płótna na nim samym trwa około dwa
  // razy dłużej, bo przeglądarka najpierw robi jego kopię.
  let zapasowe = document.createElement("canvas");
  kontener.append(plotno);
  let klatka: number | null = null;
  let doOdswiezenia: Obrys | null = null; // na tablicy
  // Widok, dla którego powstał obraz na płótnie. Do najbliższej klatki może być starszy niż `widok`.
  let narysowany = { ...widok };

  function calePlotno(): Obrys {
    return { x0: 0, y0: 0, x1: plotno.width, y1: plotno.height };
  }

  function rysujNaTablicy(rysowanie: Rysowanie, piksele: Obrys) {
    ctx.save();
    ustawWidok(ctx, narysowany, devicePixelRatio);
    const obszar = obszarNaTablicy(narysowany, devicePixelRatio, piksele);
    rysowanie(ctx, obszar, ukladWidoku(narysowany, devicePixelRatio));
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

  function przesunObraz(dx: number, dy: number) {
    const poprzednie = plotno;
    plotno = zapasowe;
    zapasowe = poprzednie;
    ctx = plotno.getContext("2d")!;
    ctx.save();
    ctx.globalCompositeOperation = "copy"; // zastępuje to, co zostało z dawnego widoku
    ctx.drawImage(poprzednie, dx, dy);
    ctx.restore();
    poprzednie.replaceWith(plotno);
  }

  function nadazZaWidokiem() {
    if (widok.przyblizenie !== narysowany.przyblizenie) {
      narysowany = { ...widok };
      doOdswiezenia = WSZYSTKO; // rozciągnięty obraz byłby nieostry
      return;
    }
    const { dx, dy } = przesuniecieObrazu(narysowany, widok, devicePixelRatio);
    narysowany = { ...widok };
    if (dx === 0 && dy === 0) return;
    const { width, height } = plotno;
    if (Math.abs(dx) >= width || Math.abs(dy) >= height) {
      doOdswiezenia = WSZYSTKO; // z gotowego obrazu nic nie zostaje, a paski byłyby większe od płótna
      return;
    }
    przesunObraz(dx, dy);
    if (dx !== 0) narysujOdNowa({ x0: dx > 0 ? 0 : width + dx, y0: 0, x1: dx > 0 ? dx : width, y1: height });
    if (dy !== 0) narysujOdNowa({ x0: 0, y0: dy > 0 ? 0 : height + dy, x1: width, y1: dy > 0 ? dy : height });
  }

  function popros() {
    klatka ??= requestAnimationFrame(() => {
      nadazZaWidokiem();
      if (doOdswiezenia) {
        const piksele = obszarNaEkranie(narysowany, devicePixelRatio, doOdswiezenia);
        narysujOdNowa(czescWspolna(piksele, calePlotno()));
      }
      klatka = null;
      doOdswiezenia = null;
    });
  }

  return {
    odswiez(obszar = WSZYSTKO) {
      // Reszty nie ma na płótnie. Gdy się odsłoni, narysuje ją `nadazZaWidokiem`, a bez tego przycięcia zmiany po dwóch
      // stronach ekranu odświeżałyby go całego.
      const naPlotnie = czescWspolna(obszar, obszarNaTablicy(narysowany, devicePixelRatio, calePlotno()));
      if (!pusty(naPlotnie)) doOdswiezenia = doOdswiezenia ? suma(doOdswiezenia, naPlotnie) : naPlotnie;
      popros();
    },
    nadaz: popros,
    dorysuj(rysowanie) {
      rysujNaTablicy(rysowanie, calePlotno());
    },
    pokaz(widoczna) {
      for (const kazde of [plotno, zapasowe]) kazde.style.display = widoczna ? "" : "none";
    },
    dopasuj() {
      for (const kazde of [plotno, zapasowe]) {
        kazde.width = Math.round(kontener.clientWidth * devicePixelRatio);
        kazde.height = Math.round(kontener.clientHeight * devicePixelRatio);
      }
      narysowany = { ...widok };
      narysujOdNowa(calePlotno()); // zmiana wymiarów czyści płótno, więc czekanie na klatkę dałoby mignięcie
    },
    usun() {
      if (klatka !== null) cancelAnimationFrame(klatka);
      plotno.remove();
    },
  };
}
