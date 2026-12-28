/**
 * Pismo tekstów na tablicy: czcionka, podział na wiersze i ich rozmieszczenie. Pole do pisania i gotowy tekst biorą je stąd,
 * więc wyglądają tak samo.
 */
import type { Fragment } from "./rodzaje/tekst";

export const LACINSKA = "Kreda";
/** Litery, których nie ma w podstawowym pliku, np. „ł”. */
export const ROZSZERZONA = "Kreda Ext";
export const RODZINA = `"${LACINSKA}", "${ROZSZERZONA}", sans-serif`;

// W rozmiarach liter.
export const WYSOKOSC_WIERSZA = 1.35;
/** Od góry wiersza do linii, na której stoją litery. Tak samo ustawia je przeglądarka, gdy wiersz Open Sans ma tę wysokość. */
const LINIA_PISMA = 1.063;

/** Litery rysują się i mierzą zawsze w tej wielkości, a potem skalują, więc szerokość nie zależy od przybliżenia. */
const WZORCOWY_ROZMIAR = 100;

export function ustawPismo(ctx: CanvasRenderingContext2D) {
  ctx.font = `${WZORCOWY_ROZMIAR}px ${RODZINA}`;
  ctx.textRendering = "geometricPrecision"; // bez tego szerokość zmienia się skokami i nie zgadza z polem do pisania
}

/** `ctx` musi mieć ustawione pismo. */
export function szerokoscTekstu(ctx: CanvasRenderingContext2D, { tekst, rozmiar }: Pick<Fragment, "tekst" | "rozmiar">): number {
  return (ctx.measureText(tekst).width * rozmiar) / WZORCOWY_ROZMIAR;
}

/** Części fragmentów wierszami. Każdy wiersz ma co najmniej jedną, choćby pustą. */
export function podzielNaWiersze(fragmenty: Fragment[]): Fragment[][] {
  const wiersze: Fragment[][] = [[]];
  for (const fragment of fragmenty) {
    fragment.tekst.split("\n").forEach((tekst, i) => {
      if (i > 0) wiersze.push([]);
      wiersze[wiersze.length - 1].push({ ...fragment, tekst });
    });
  }
  return wiersze;
}

export function najwiekszyRozmiar(fragmenty: Fragment[]): number {
  return Math.max(...fragmenty.map(({ rozmiar }) => rozmiar));
}

/** Rysuje fragmenty od lewego górnego rogu `x`, `y`. */
export function narysujPismo(ctx: CanvasRenderingContext2D, fragmenty: Fragment[], x: number, y: number) {
  ustawPismo(ctx);
  let gora = y;
  for (const wiersz of podzielNaWiersze(fragmenty)) {
    const rozmiar = najwiekszyRozmiar(wiersz);
    let lewy = x;
    for (const czesc of wiersz) {
      const skala = czesc.rozmiar / WZORCOWY_ROZMIAR;
      ctx.save();
      ctx.translate(lewy, gora + LINIA_PISMA * rozmiar);
      ctx.scale(skala, skala);
      ctx.fillStyle = czesc.kolor;
      ctx.fillText(czesc.tekst, 0, 0);
      ctx.restore();
      lewy += szerokoscTekstu(ctx, czesc);
    }
    gora += WYSOKOSC_WIERSZA * rozmiar;
  }
}
