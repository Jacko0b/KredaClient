/** Wysyłanie mojego śladu lasera: części zebrane od poprzedniej wiadomości idą razem. */
import type { Punkt } from "../tablica/geometria";
import { ciagnieSieDalej } from "../tablica/slady";
import { najwyzejCo } from "./odstep";
import type { CzescSladu } from "./protokol";

const ODSTEP = 50;

/** Zwraca funkcję, która dostaje każdą nową część mojego śladu, razem z końcem poprzedniej. */
export function wysylanieSladu(wyslij: (czesc: CzescSladu) => void): (punkty: Punkt[]) => void {
  /** Części, których nie da się połączyć. Każda idzie we własnej wiadomości. */
  const czekaja: Punkt[][] = [];

  const wyslijNastepna = najwyzejCo(ODSTEP, () => {
    const czesc = czekaja.shift();
    if (!czesc) return;
    const [{ x, y }, ...dalsze] = czesc;
    const przesuniecia = dalsze.map(
      (punkt, i): [number, number] => [punkt.x - czesc[i].x, punkt.y - czesc[i].y],
    );
    wyslij({ x, y, przesuniecia });
    if (czekaja.length > 0) wyslijNastepna();
  });

  return (punkty) => {
    const ostatnia = czekaja.at(-1);
    // Naciśnięcie idzie samo, bo po części z jednym punktem odbiorca poznaje nową linię.
    if (ostatnia && ostatnia.length > 1 && ciagnieSieDalej(ostatnia, punkty)) ostatnia.push(...punkty.slice(1));
    else czekaja.push([...punkty]);
    wyslijNastepna();
  };
}
