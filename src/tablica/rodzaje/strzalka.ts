/** Strzałka: prosta linia z grotem na wybranych końcach albo bez grotów. Pola opisuje PROTOKOL.md serwera. */
import {
  czescWspolna, odleglosc, odlegloscOdOdcinka, powieksz, prostokat, przeskalowany, punktPomiedzy, type Punkt,
} from "../geometria";
import { narysujZKryciem } from "../krycie";
import type { Konce, Przypiecia, Rodzaj } from "./rodzaj";
import type { Styl } from "./styl";

export type Groty = "brak" | "poczatek" | "koniec" | "oba";

/** `x` i `y` to początek, a `dx` i `dy` droga do końca. */
export interface Strzalka extends Styl, Punkt {
  id: string;
  rodzaj: "strzalka";
  dx: number;
  dy: number;
  groty: Groty;
  /** Nie ma ich strzałka, która ma oba końce wolne. */
  przypiecia?: Przypiecia;
}

/** Grot krótkiej strzałki zajmuje najwyżej taką część jej długości, więc dwa groty nigdy się nie stykają. */
const NAJWIEKSZA_CZESC = 0.4;
/** W tej części grotu, licząc od czubka, kończy się linia. Bliżej czubka wystawałaby zza niego. */
const KONIEC_LINII = 0.7;

/** To, co widać: linia i trójkąty grotów. Krótka strzałka jest cieńsza, niż mówi jej `grubosc`. */
interface Budowa {
  od: Punkt;
  cel: Punkt;
  grubosc: number;
  groty: Trojkat[];
}

type Trojkat = [czubek: Punkt, Punkt, Punkt];

export function strzalkaMiedzy(
  id: string, groty: Groty, styl: Styl, poczatek: Punkt, koniec: Punkt, przypiecia: Przypiecia = {},
): Strzalka {
  const { kolor, grubosc, krycie } = styl;
  const wolna: Strzalka = { id, rodzaj: "strzalka", ...miedzy({ poczatek, koniec }), groty, kolor, grubosc, krycie };
  return zPrzypieciami(wolna, przypiecia);
}

export const strzalka: Rodzaj<Strzalka> = {
  narysuj(ctx, element, obszar) {
    const { od, cel, grubosc, groty } = budowa(element);
    narysujZKryciem(ctx, element.krycie, czescWspolna(strzalka.obrys(element), obszar), (ctx) => {
      ctx.strokeStyle = element.kolor;
      ctx.fillStyle = element.kolor;
      ctx.lineWidth = grubosc;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (odleglosc(od, cel) > 0) {
        ctx.moveTo(od.x, od.y);
        ctx.lineTo(cel.x, cel.y);
        ctx.stroke();
      } else {
        ctx.arc(od.x, od.y, grubosc / 2, 0, 2 * Math.PI); // linii bez długości stroke() nie rysuje
        ctx.fill();
      }
      for (const [czubek, a, b] of groty) {
        ctx.beginPath();
        ctx.moveTo(czubek.x, czubek.y);
        ctx.lineTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.fill();
      }
    });
  },

  // Nie zależy od długości ani kierunku, więc serwer liczy go tak samo, a przy zmianie rozmiaru zapas się nie zmienia.
  obrys(element) {
    const { poczatek, koniec } = konceStrzalki(element);
    const szerokosc = element.groty === "brak" ? element.grubosc : bokGrotu(element);
    return powieksz(prostokat(poczatek, koniec), Math.ceil(szerokosc / 2));
  },

  trafiony(element, punkt, promien) {
    const { od, cel, grubosc, groty } = budowa(element);
    if (odlegloscOdOdcinka(punkt, od, cel) <= promien + grubosc / 2) return true;
    return groty.some((grot) => odTrojkata(punkt, grot) <= promien);
  },

  przesun(element, dx, dy) {
    return { ...element, x: element.x + dx, y: element.y + dy };
  },

  skaluj(element, skalaX, skalaY, wzgledem) {
    const { poczatek, koniec } = konceStrzalki(element);
    return {
      ...element,
      ...miedzy({
        poczatek: przeskalowany(poczatek, skalaX, skalaY, wzgledem),
        koniec: przeskalowany(koniec, skalaX, skalaY, wzgledem),
      }),
    };
  },

  konce: {
    podaj: konceStrzalki,
    przypiecia: (element) => element.przypiecia ?? {},
    zmien: (element, konce, przypiecia) => zPrzypieciami({ ...element, ...miedzy(konce) }, przypiecia),
  },
};

function zPrzypieciami(element: Strzalka, przypiecia: Przypiecia): Strzalka {
  const wynik: Strzalka = { ...element, przypiecia };
  if (!przypiecia.poczatek && !przypiecia.koniec) delete wynik.przypiecia;
  return wynik;
}

function konceStrzalki({ x, y, dx, dy }: Strzalka): Konce {
  return { poczatek: { x, y }, koniec: { x: x + dx, y: y + dy } };
}

function miedzy({ poczatek, koniec }: Konce): Pick<Strzalka, "x" | "y" | "dx" | "dy"> {
  return { x: poczatek.x, y: poczatek.y, dx: koniec.x - poczatek.x, dy: koniec.y - poczatek.y };
}

/** Długość i zarazem szerokość grotu, zanim zmaleje w krótkiej strzałce. */
function bokGrotu({ grubosc }: Strzalka): number {
  return 3 * grubosc + 60;
}

function budowa(element: Strzalka): Budowa {
  const { groty, grubosc } = element;
  const { poczatek, koniec } = konceStrzalki(element);
  const dlugosc = odleglosc(poczatek, koniec);
  if (groty === "brak" || dlugosc === 0) return { od: poczatek, cel: koniec, grubosc, groty: [] };

  const pelny = bokGrotu(element);
  const bok = Math.min(pelny, NAJWIEKSZA_CZESC * dlugosc);
  const czesc = bok / dlugosc;
  const naPoczatku = groty !== "koniec";
  const naKoncu = groty !== "poczatek";
  return {
    od: naPoczatku ? punktPomiedzy(poczatek, koniec, KONIEC_LINII * czesc) : poczatek,
    cel: naKoncu ? punktPomiedzy(koniec, poczatek, KONIEC_LINII * czesc) : koniec,
    grubosc: (grubosc * bok) / pelny,
    groty: [
      ...(naPoczatku ? [grot(poczatek, koniec, czesc)] : []),
      ...(naKoncu ? [grot(koniec, poczatek, czesc)] : []),
    ],
  };
}

/** Grot zajmuje podaną część drogi od czubka do drugiego końca, a podstawę ma tak szeroką, jak sam jest długi. */
function grot(czubek: Punkt, drugiKoniec: Punkt, czesc: number): Trojkat {
  const podstawa = punktPomiedzy(czubek, drugiKoniec, czesc);
  const wBokX = (podstawa.y - czubek.y) / 2;
  const wBokY = (czubek.x - podstawa.x) / 2;
  return [
    czubek,
    { x: podstawa.x + wBokX, y: podstawa.y + wBokY },
    { x: podstawa.x - wBokX, y: podstawa.y - wBokY },
  ];
}

/** Zero wewnątrz trójkąta. */
function odTrojkata(punkt: Punkt, [a, b, c]: Trojkat): number {
  const strony = [strona(punkt, a, b), strona(punkt, b, c), strona(punkt, c, a)];
  if (strony.every((s) => s >= 0) || strony.every((s) => s <= 0)) return 0;
  return Math.min(odlegloscOdOdcinka(punkt, a, b), odlegloscOdOdcinka(punkt, b, c), odlegloscOdOdcinka(punkt, c, a));
}

/** Znak mówi, po której stronie prostej przez `od` i `cel` leży punkt. */
function strona(punkt: Punkt, od: Punkt, cel: Punkt): number {
  return (cel.x - od.x) * (punkt.y - od.y) - (cel.y - od.y) * (punkt.x - od.x);
}
