/** Nazwa otwartej tablicy, jedna dla nagłówka i tytułu karty. Zmienia ją pokój i mój zapis. */
import { useCallback, useRef, useState } from "react";
import { zapiszNazweTablicy } from "../polaczenie/tablice";

const LIMIT_ZAPISU = 10_000;

export function useNazwaTablicy(id: string, poczatkowa: string) {
  const [nazwa, setNazwa] = useState(poczatkowa);
  const zPokoju = useRef(0); // ile razy nazwę podał pokój

  const poNazwie = useCallback((nowa: string) => {
    zPokoju.current++;
    setNazwa(nowa);
  }, []);

  const zapiszNazwe = async (nowa: string) => {
    const przedZapisem = zPokoju.current;
    const zapisana = await zapiszNazweTablicy(id, nowa, AbortSignal.timeout(LIMIT_ZAPISU));
    // Nazwa, która przyszła z pokoju w trakcie, może być nowsza od mojej, a o mojej pokój i tak powie.
    if (zPokoju.current === przedZapisem) setNazwa(zapisana);
  };

  return { nazwa, poNazwie, zapiszNazwe };
}
