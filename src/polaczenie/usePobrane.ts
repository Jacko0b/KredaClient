/** Dane pobierane przy otwarciu ekranu: ładowanie, wynik albo błąd, ponowna próba i odświeżenie po zmianie. */
import { useCallback, useEffect, useRef, useState } from "react";

type Pobrane<T> = { etap: "ladowanie" } | { etap: "gotowe"; dane: T } | { etap: "blad"; blad: unknown };

/** Pobiera od nowa, gdy zmieni się funkcja, więc musi być stała między odświeżeniami komponentu. */
export function usePobrane<T>(pobierz: () => Promise<T>) {
  const [pobrane, setPobrane] = useState<Pobrane<T>>({ etap: "ladowanie" });
  const ostatnie = useRef(0);

  /** Do nadejścia nowych danych zostawia na ekranie poprzednie. */
  const odswiez = useCallback(async () => {
    const numer = ++ostatnie.current;
    const wynik = await pobierz().then(
      (dane): Pobrane<T> => ({ etap: "gotowe", dane }),
      (blad: unknown): Pobrane<T> => ({ etap: "blad", blad }),
    );
    if (numer === ostatnie.current) setPobrane(wynik); // starsza odpowiedź nie może zastąpić nowszej
  }, [pobierz]);

  const pobierzOdNowa = useCallback(() => {
    setPobrane({ etap: "ladowanie" });
    void odswiez();
  }, [odswiez]);

  useEffect(pobierzOdNowa, [pobierzOdNowa]);

  return { pobrane, sprobujPonownie: pobierzOdNowa, odswiez };
}
