/** Kształt: obrys prostokąta albo koła, pusty w środku. Pola opisuje PROTOKOL.md serwera. */
import { czescWspolna, odleglosc, powieksz, prostokat, przeskalowany, type Punkt } from "../geometria";
import { narysujZKryciem } from "../krycie";
import type { Rodzaj } from "./rodzaj";
import type { Styl } from "./styl";

export type Figura = "prostokat" | "kolo";

/** `x` i `y` to lewy górny róg. Położenie i rozmiar dotyczą środka linii. */
interface Wymiary extends Punkt {
  szerokosc: number;
  wysokosc: number;
}

export interface Ksztalt extends Styl, Wymiary {
  id: string;
  rodzaj: "ksztalt";
  figura: Figura;
}

/** Tyle połowień ćwiartki elipsy wystarcza, żeby trafić w dziesiątą część jednostki także na elipsie wielkości tablicy. */
const POLOWIENIA = 40;

/** Kształt wpisany w prostokąt o podanych przeciwległych rogach. */
export function ksztaltMiedzy(id: string, figura: Figura, styl: Styl, a: Punkt, b: Punkt): Ksztalt {
  const { kolor, grubosc, krycie } = styl;
  return { id, rodzaj: "ksztalt", figura, ...wymiary(a, b), kolor, grubosc, krycie };
}

export const ksztalt: Rodzaj<Ksztalt> = {
  narysuj(ctx, element, obszar) {
    const widoczny = czescWspolna(ksztalt.obrys(element), obszar);
    narysujZKryciem(ctx, element.krycie, widoczny, (ctx) => {
      ctx.strokeStyle = element.kolor;
      ctx.lineWidth = element.grubosc;
      ctx.lineJoin = "round";
      ctx.beginPath();
      dodajFigure(ctx, element);
      ctx.stroke();
    });
  },

  obrys(element) {
    return powieksz(prostokat(element, przeciwleglyRog(element)), Math.ceil(element.grubosc / 2));
  },

  trafiony(element, punkt, promien) {
    const odLinii = element.figura === "kolo" ? odElipsy(element, punkt) : odBokow(element, punkt);
    return odLinii <= promien + element.grubosc / 2;
  },

  przesun(element, dx, dy) {
    return { ...element, x: element.x + dx, y: element.y + dy };
  },

  skaluj(element, skalaX, skalaY, wzgledem) {
    // Zaokrągla rogi, a nie boki, żeby kształty stykające się przed zmianą stykały się i po niej.
    const [a, b] = [element, przeciwleglyRog(element)].map((rog) => przeskalowany(rog, skalaX, skalaY, wzgledem));
    return { ...element, ...wymiary(a, b) };
  },
};

function wymiary(a: Punkt, b: Punkt): Wymiary {
  const { x0, y0, x1, y1 } = prostokat(a, b);
  return { x: x0, y: y0, szerokosc: x1 - x0, wysokosc: y1 - y0 };
}

function przeciwleglyRog({ x, y, szerokosc, wysokosc }: Wymiary): Punkt {
  return { x: x + szerokosc, y: y + wysokosc };
}

function dodajFigure(ctx: CanvasRenderingContext2D, { figura, x, y, szerokosc, wysokosc }: Ksztalt) {
  if (figura === "prostokat") {
    ctx.rect(x, y, szerokosc, wysokosc);
    return;
  }
  const [a, b] = [szerokosc / 2, wysokosc / 2];
  ctx.ellipse(x + a, y + b, a, b, 0, 0, 2 * Math.PI);
  ctx.closePath(); // zaokrągla koniec płaskiej elipsy
}

/** Odległość punktu od boków prostokąta, także z jego wnętrza. */
function odBokow(element: Wymiary, { x, y }: Punkt): number {
  const rog = przeciwleglyRog(element);
  // O ile punkt wystaje poza prostokąt na każdej osi. Wewnątrz to liczby ujemne.
  const dx = Math.max(element.x - x, x - rog.x);
  const dy = Math.max(element.y - y, y - rog.y);
  if (dx <= 0 && dy <= 0) return -Math.max(dx, dy);
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
}

/**
 * Odległość punktu od elipsy, także z jej wnętrza. Wzoru na nią nie ma. Wystarczy jednak ćwiartka, w której leży punkt: jest na
 * niej jedno najbliższe miejsce, a odległość maleje aż do niego i potem rośnie, więc da się je znaleźć połowieniem.
 */
function odElipsy({ x, y, szerokosc, wysokosc }: Wymiary, punkt: Punkt): number {
  const [a, b] = [szerokosc / 2, wysokosc / 2];
  const wCwiartce = { x: Math.abs(punkt.x - x - a), y: Math.abs(punkt.y - y - b) };
  const naElipsie = (kat: number): Punkt => ({ x: a * Math.cos(kat), y: b * Math.sin(kat) });
  let [od, cel] = [0, Math.PI / 2];
  for (let i = 0; i < POLOWIENIA; i++) {
    const kat = (od + cel) / 2;
    const miejsce = naElipsie(kat);
    // Znak pochodnej kwadratu odległości.
    const oddalaSie =
      (miejsce.y - wCwiartce.y) * b * Math.cos(kat) - (miejsce.x - wCwiartce.x) * a * Math.sin(kat) > 0;
    if (oddalaSie) cel = kat;
    else od = kat;
  }
  return odleglosc(wCwiartce, naElipsie(od));
}
