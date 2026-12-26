/** Wysyłanie mojego śladu lasera: części zebrane od poprzedniej wiadomości idą razem. */
import type { Punkt } from "../tablica/geometria";
import { ciagnieSieDalej } from "../tablica/slady";
import { najwyzejCo } from "./odstep";
import type { CzescSladu } from "./protokol";

const ODSTEP = 50;

/** Zwraca funkcję, która dostaje każdą nową część mojego śladu, razem z końcem poprzedniej. */
export function wysylanieSladu(wyslij: (czesc: CzescSladu) => void): (punkty: Punkt[]) => void {
  /** Osobne linie, np. po puszczeniu i ponownym naciśnięciu. Każda idzie we własnej wiadomości. */
  const czekaja: Punkt[][] = [];

  const wyslijNastepna = najwyzejCo(ODSTEP, () => {
    const linia = czekaja.shift();
    if (!linia) return;
    const [{ x, y }, ...dalsze] = linia;
    const przesuniecia = dalsze.map(
      (punkt, i): [number, number] => [punkt.x - linia[i].x, punkt.y - linia[i].y],
    );
    wyslij({ x, y, przesuniecia });
    if (czekaja.length > 0) wyslijNastepna();
  });

  return (punkty) => {
    const ostatnia = czekaja.at(-1);
    if (ostatnia && ciagnieSieDalej(ostatnia, punkty)) ostatnia.push(...punkty.slice(1));
    else czekaja.push([...punkty]);
    wyslijNastepna();
  };
}
