/** Usuwa z linii punkty, bez których wygląda tak samo (algorytm Ramera, Douglasa i Peuckera, liczący też grubość). */
import { najblizszaCzesc, odleglosc, pomiedzy, punktPomiedzy, type Punkt } from "./geometria";

// Czas i głębokość rekurencji rosną z liczbą punktów, więc długa linia upraszcza się blokami. Końce bloków zostają.
const BLOK = 1000;

/**
 * Brzeg uproszczonej linii leży najwyżej o `tolerancja` od pierwotnego, w położeniu i w grubości.
 * `promien` podaje połowę grubości linii w punkcie.
 */
export function usunZbednePunkty<P extends Punkt>(punkty: P[], promien: (punkt: P) => number, tolerancja: number): P[] {
  const zostaja = [punkty[0]];

  /** Dodaje do wyniku potrzebne punkty po `od`, aż do `cel` włącznie. */
  function uprosc(od: number, cel: number) {
    let najdalszy = od;
    let najwiekszaRoznica = tolerancja;
    for (let i = od + 1; i < cel; i++) {
      const roznica = roznicaOdLinii(punkty[i], punkty[od], punkty[cel]);
      if (roznica > najwiekszaRoznica) {
        najdalszy = i;
        najwiekszaRoznica = roznica;
      }
    }
    if (najdalszy === od) {
      zostaja.push(punkty[cel]);
    } else {
      uprosc(od, najdalszy);
      uprosc(najdalszy, cel);
    }
  }

  function roznicaOdLinii(punkt: P, od: P, cel: P): number {
    const czesc = najblizszaCzesc(punkt, od, cel);
    const roznicaGrubosci = Math.abs(promien(punkt) - pomiedzy(promien(od), promien(cel), czesc));
    return Math.max(odleglosc(punkt, punktPomiedzy(od, cel, czesc)), roznicaGrubosci);
  }

  const ostatni = punkty.length - 1;
  for (let od = 0; od < ostatni; od += BLOK) uprosc(od, Math.min(od + BLOK, ostatni));
  return zostaja;
}
