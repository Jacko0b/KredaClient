/** Tekst: fragmenty z własnym rozmiarem i kolorem w prostokącie, który zmierzyła przeglądarka autora. Pola opisuje PROTOKOL.md serwera. */
import { nachodza, otoczenie, powieksz, przeskalowany, przeskalowanyBok } from "../geometria";
import { najwiekszyRozmiar, narysujPismo } from "../pismo";
import type { Rodzaj } from "./rodzaj";

/** Taką część rozmiaru litery mogą wystawać poza prostokąt, np. ogonek „j”. Serwer liczy obrys elementu z taką samą. */
const WYSTAJE = 0.1;

export interface Fragment {
  /** Wiersze rozdziela `\n`. */
  tekst: string;
  /** Wysokość liter w dziesiątych częściach jednostki. */
  rozmiar: number;
  /** W zapisie #rrggbb. */
  kolor: string;
}

export interface Tekst {
  id: string;
  rodzaj: "tekst";
  /** Lewy górny róg. */
  x: number;
  y: number;
  szerokosc: number;
  wysokosc: number;
  fragmenty: Fragment[];
}

export const tekst: Rodzaj<Tekst> = {
  narysuj(ctx, element, _obszar, { czcionkaGotowa }) {
    if (!czcionkaGotowa()) return;
    const { x0, y0, x1, y1 } = tekst.obrys(element);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.clip(); // pismo spoza Open Sans bywa wyższe od wiersza, a poza obrysem zostałby po nim ślad
    narysujPismo(ctx, element.fragmenty, element.x, element.y);
    ctx.restore();
  },

  obrys({ x, y, szerokosc, wysokosc, fragmenty }) {
    const prostokat = { x0: x, y0: y, x1: x + szerokosc, y1: y + wysokosc };
    return powieksz(prostokat, Math.ceil(najwiekszyRozmiar(fragmenty) * WYSTAJE));
  },

  trafiony(element, punkt, promien) {
    return nachodza(tekst.obrys(element), otoczenie(punkt, promien));
  },

  przesun(element, dx, dy) {
    return { ...element, x: element.x + dx, y: element.y + dy };
  },

  skaluj(element, skalaX, skalaY, wzgledem) {
    // Rozmiar liter jest całkowity, więc prostokąt rośnie tyle razy co on po zaokrągleniu. Inaczej by do nich nie pasował.
    const rozmiar = najwiekszyRozmiar(element.fragmenty);
    const skala = przeskalowanyBok(rozmiar, skalaX) / rozmiar;
    return {
      ...element,
      ...przeskalowany(element, skalaX, skalaY, wzgledem),
      szerokosc: przeskalowanyBok(element.szerokosc, skala),
      wysokosc: przeskalowanyBok(element.wysokosc, skala),
      fragmenty: element.fragmenty.map((fragment) => ({ ...fragment, rozmiar: przeskalowanyBok(fragment.rozmiar, skala) })),
    };
  },

  trzymaProporcje: true,
};

export function jestTekstem(element: { rodzaj: string }): element is Tekst {
  return element.rodzaj === "tekst";
}

export function trescTekstu({ fragmenty }: Tekst): string {
  return fragmenty.map(({ tekst }) => tekst).join("");
}
