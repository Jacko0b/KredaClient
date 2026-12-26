/** Płynne przejście do innego widoku: wyznacza drogę i prowadzi po niej klatka po klatce, dopóki ktoś go nie zatrzyma. */
import { odleglosc, punktPomiedzy, type Punkt } from "./geometria";
import { dlugoscNaTablicy, miejsceNaTablicy, widokZMiejscem, type Widok } from "./widok";

const CZAS = 300;
/** Z dalszego miejsca droga zaczyna się dopiero tyle przekątnych ekranu od celu: widać kierunek, a kropki nie migoczą. */
const NAJDALEJ = 1.5;

/** Zwraca widok w podanej części drogi (0–1). `srodekEkranu` jest w pikselach CSS od rogu płótna. */
export function wyznaczDroge(od: Widok, cel: Widok, srodekEkranu: Punkt): (czesc: number) => Widok {
  const koniec = miejsceNaTablicy(cel, srodekEkranu);
  const obecne = miejsceNaTablicy(od, srodekEkranu);
  const przekatna = dlugoscNaTablicy(cel, 2 * Math.hypot(srodekEkranu.x, srodekEkranu.y));
  const doCelu = odleglosc(obecne, koniec);
  const poczatek = doCelu > NAJDALEJ * przekatna ? punktPomiedzy(koniec, obecne, (NAJDALEJ * przekatna) / doCelu) : obecne;
  return (czesc) => {
    if (czesc === 1) return cel;
    const przyblizenie = od.przyblizenie * (cel.przyblizenie / od.przyblizenie) ** czesc;
    return widokZMiejscem(punktPomiedzy(poczatek, koniec, czesc), srodekEkranu, przyblizenie);
  };
}

/** `pokaz` dostaje widok w każdej klatce, a `poDojsciu` woła się raz, po ostatniej. Zatrzymane przejście go nie woła. */
export function utworzPrzejscie(pokaz: (widok: Widok) => void, poDojsciu: () => void) {
  let klatka: number | null = null;

  /** Widok zostaje tam, gdzie był w ostatniej klatce. Zwraca false, gdy nic nie trwało. */
  function zatrzymaj(): boolean {
    if (klatka === null) return false;
    cancelAnimationFrame(klatka);
    klatka = null;
    return true;
  }

  return {
    zatrzymaj,
    zacznij(droga: (czesc: number) => Widok) {
      zatrzymaj();
      const czas = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : CZAS;
      const start = performance.now();
      const krok = () => {
        const postep = czas === 0 ? 1 : Math.min(1, (performance.now() - start) / czas);
        klatka = postep < 1 ? requestAnimationFrame(krok) : null;
        pokaz(droga(1 - (1 - postep) ** 3));
        if (postep === 1) poDojsciu();
      };
      krok();
    },
  };
}
