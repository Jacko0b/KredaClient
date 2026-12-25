/**
 * Usuwa z kreski punkty, bez których wygląda tak samo. Najpierw wybiera je dla łamanej (algorytm Ramera, Douglasa
 * i Peuckera), a potem dokłada tam, gdzie krzywa z wybranych odchodzi od krzywej ze wszystkich.
 */
import { najblizszaCzesc, odleglosc, type Punkt } from "./geometria";
import { luki, naOdcinku, punktyLuku, type PunktLinii } from "./krzywa";

// Czas i głębokość rekurencji rosną z liczbą punktów, więc długa linia upraszcza się blokami. Końce bloków zostają.
const BLOK = 1000;

/**
 * Uproszczona linia odchodzi od pierwotnej najwyżej o `tolerancja`, w położeniu i w grubości.
 * `promien` podaje połowę grubości linii w punkcie.
 */
export function usunZbednePunkty<P extends Punkt>(punkty: P[], promien: (punkt: P) => number, tolerancja: number): P[] {
  const linia = punkty.map((punkt) => ({ x: punkt.x, y: punkt.y, promien: promien(punkt) }));
  return dopasujKrzywa(linia, wybierzDlaLamanej(linia, tolerancja), tolerancja).map((i) => punkty[i]);
}

/** Numery punktów, które wystarczą łamanej. */
function wybierzDlaLamanej(linia: PunktLinii[], tolerancja: number): number[] {
  const zostaja = [0];

  /** Dodaje do wyniku potrzebne punkty po `od`, aż do `cel` włącznie. */
  function uprosc(od: number, cel: number) {
    let najdalszy = od;
    let najwiekszaRoznica = tolerancja;
    for (let i = od + 1; i < cel; i++) {
      const roznica = roznicaOdOdcinka(linia[i], linia[od], linia[cel]);
      if (roznica > najwiekszaRoznica) {
        najdalszy = i;
        najwiekszaRoznica = roznica;
      }
    }
    if (najdalszy === od) {
      zostaja.push(cel);
    } else {
      uprosc(od, najdalszy);
      uprosc(najdalszy, cel);
    }
  }

  const ostatni = linia.length - 1;
  for (let od = 0; od < ostatni; od += BLOK) uprosc(od, Math.min(od + BLOK, ostatni));
  return zostaja;
}

/** Dzieli na pół odstępy między wybranymi punktami, dopóki krzywa z wybranych nie przylega do krzywej ze wszystkich. */
function dopasujKrzywa(linia: PunktLinii[], zostaja: number[], tolerancja: number): number[] {
  const dokladnosc = tolerancja / 4;
  const wzor = luki(linia).map((luk) => punktyLuku(luk, dokladnosc));
  for (;;) {
    const doPodzialu = zleOdstepy(wzor, linia, zostaja, tolerancja, dokladnosc);
    const gestsze = zostaja.flatMap((numer, i) => {
      const polowa = Math.floor((numer + zostaja[i + 1]) / 2);
      return doPodzialu.has(i) && polowa > numer ? [numer, polowa] : [numer];
    });
    if (gestsze.length === zostaja.length) return zostaja;
    zostaja = gestsze;
  }
}

/**
 * Odstępy, od których zależą źle ułożone łuki uproszczonej krzywej. Odstęp `i` leży między wybranymi punktami `i` oraz
 * `i + 1`. Łuk `i` wzoru steruje punktem `i + 1` linii.
 */
function zleOdstepy(
  wzor: PunktLinii[][],
  linia: PunktLinii[],
  zostaja: number[],
  tolerancja: number,
  dokladnosc: number,
): Set<number> {
  const uproszczone = luki(zostaja.map((i) => linia[i])).map((luk) => [luk.od, ...punktyLuku(luk, dokladnosc)]);
  const zle = new Set<number>();
  let wybrany = 0; // ostatni wybrany punkt nie dalej niż punkt sterujący łukiem wzoru
  for (let punkt = 1; punkt < linia.length - 1; punkt++) {
    if (zostaja[wybrany + 1] === punkt) wybrany++;
    // Obok pominiętego punktu biegną łuki obu sąsiednich wybranych, a obok wybranego tylko jego własny.
    const sterujace = zostaja[wybrany] === punkt ? [wybrany] : [wybrany, wybrany + 1];
    const obok = sterujace.map((i) => uproszczone[Math.min(Math.max(i - 1, 0), uproszczone.length - 1)]);
    const przylega = wzor[punkt - 1].every((miejsce) => obok.some((luk) => lezyNa(luk, miejsce, tolerancja)));
    if (!przylega) sterujace.forEach((i) => zle.add(i - 1).add(i));
  }
  return zle;
}

function lezyNa(lamana: PunktLinii[], punkt: PunktLinii, tolerancja: number): boolean {
  return lamana.some((cel, i) => i > 0 && roznicaOdOdcinka(punkt, lamana[i - 1], cel) <= tolerancja);
}

/** Większa z różnic: położenia i połowy grubości. */
function roznicaOdOdcinka(punkt: PunktLinii, od: PunktLinii, cel: PunktLinii): number {
  const najblizszy = naOdcinku(od, cel, najblizszaCzesc(punkt, od, cel));
  return Math.max(odleglosc(punkt, najblizszy), Math.abs(punkt.promien - najblizszy.promien));
}
