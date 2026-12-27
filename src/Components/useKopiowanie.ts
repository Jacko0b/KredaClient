/**
 * Kopiowanie linku do schowka, wspólne dla zaproszenia i linku do tablicy: potwierdzenie na chwilę, a po odmowie
 * zaznaczony link w polu. Zdania o wyniku pokazuje ZdaniaKopiowania.tsx.
 */
import { useEffect, useRef, useState } from "react";

const CZAS_POTWIERDZENIA = 2000; // ms

/** `spoczynek` to napis przycisku, gdy nie ma czego potwierdzać. */
export function useKopiowanie(link: string, spoczynek: string) {
  const pole = useRef<HTMLInputElement>(null);
  const zdanie = useRef<HTMLParagraphElement>(null);
  // Każda próba to nowy obiekt, więc kolejna odmowa znów zaznacza link.
  const [proba, setProba] = useState<{ udana: boolean } | null>(null);

  useEffect(() => {
    if (!proba) return;
    if (proba.udana) {
      const zegar = setTimeout(() => setProba(null), CZAS_POTWIERDZENIA);
      return () => clearTimeout(zegar);
    }
    // Dopiero tutaj, bo pole może pojawić się dopiero po odmowie.
    pole.current!.focus();
    pole.current!.select();
    zdanie.current!.scrollIntoView({ block: "nearest" });
  }, [proba]);

  const skopiuj = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setProba({ udana: true });
    } catch {
      setProba({ udana: false });
    }
  };

  const skopiowano = proba?.udana === true;
  const odmowa = proba?.udana === false;
  return { pole, zdanie, skopiowano, odmowa, napis: skopiowano ? "Skopiowano ✓" : spoczynek, skopiuj };
}
