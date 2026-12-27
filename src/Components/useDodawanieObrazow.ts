/** Łączy kolejkę dodawania obrazów z ekranem tablicy i przerywa ją po wyjściu. */
import { useCallback, useEffect, useRef, useState } from "react";
import { NIC_SIE_NIE_DZIEJE, utworzDodawanie, type Dodawanie } from "../obrazy/dodawanie";
import { przygotujObraz } from "../obrazy/przygotowanie";
import { wyslijObraz } from "../polaczenie/obrazy";
import type { PlikObrazu } from "../tablica/miejsceObrazu";

interface OpcjeDodawania {
  tablica: string;
  /** Kładzie obraz na płótnie. Musi być stała między odświeżeniami. */
  wstaw: (obraz: PlikObrazu, ktory: number) => void;
  /** Osoba wybrała pliki. Musi być stała między odświeżeniami. */
  poWyborze: () => void;
}

export function useDodawanieObrazow({ tablica, wstaw, poWyborze }: OpcjeDodawania) {
  const [stan, setStan] = useState(NIC_SIE_NIE_DZIEJE);
  const dodawanieRef = useRef<Dodawanie | null>(null);

  useEffect(() => {
    const dodawanie = utworzDodawanie({
      przygotuj: przygotujObraz,
      wyslij: (obraz, poPostepie, sygnal) => wyslijObraz(tablica, obraz, poPostepie, sygnal),
      wstaw,
      poStanie: setStan,
    });
    dodawanieRef.current = dodawanie;
    return () => dodawanie.anuluj();
  }, [tablica, wstaw]);

  const dodajObrazy = useCallback((pliki: File[]) => {
    poWyborze();
    dodawanieRef.current!.dodaj(pliki);
  }, [poWyborze]);

  return {
    stan,
    /** Stała między odświeżeniami. */
    dodajObrazy,
    anuluj: () => dodawanieRef.current!.anuluj(),
    zamknijBlad: () => dodawanieRef.current!.zamknijBlad(),
  };
}
