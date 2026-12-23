/** Dane pobierane przy otwarciu ekranu: ładowanie, wynik albo błąd, i ponowna próba. */
import { useEffect, useState } from "react";

type Pobrane<T> = { etap: "ladowanie" } | { etap: "gotowe"; dane: T } | { etap: "blad"; blad: unknown };

/** Pobiera od nowa, gdy zmieni się funkcja, więc musi być stała między odświeżeniami komponentu. */
export function usePobrane<T>(pobierz: () => Promise<T>) {
  const [pobrane, setPobrane] = useState<Pobrane<T>>({ etap: "ladowanie" });
  const [proba, setProba] = useState(1);

  useEffect(() => {
    let aktualne = true;
    const zapisz = (wynik: Pobrane<T>) => {
      if (aktualne) setPobrane(wynik);
    };
    zapisz({ etap: "ladowanie" });
    pobierz().then(
      (dane) => zapisz({ etap: "gotowe", dane }),
      (blad: unknown) => zapisz({ etap: "blad", blad }),
    );
    return () => {
      aktualne = false;
    };
  }, [pobierz, proba]);

  return { pobrane, sprobujPonownie: () => setProba(proba + 1) };
}
