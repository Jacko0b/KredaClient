/** Wybór koloru: próbki z palety i „Własny kolor”, pokazane z takim kryciem, z jakim będą użyte. */
import { useEffect, useRef } from "react";
import { tenSamKolor, zKryciem } from "./wygladKresek";

type Props = {
  etykieta: string;
  kolory: { nazwa: string; kolor: string }[];
  /** W zapisie #rrggbb. Brak, gdy żaden kolor nie jest wybrany. */
  wybrany?: string;
  /** Dla czytnika ekranu, np. że nie ma jednego wybranego koloru. */
  opis?: string;
  /** Kolor z okna wyboru dociera dopiero po jego zatwierdzeniu, a nie przy każdym ruchu w oknie. */
  poZatwierdzeniu?: boolean;
  /** Ostatni kolor ustawiony w oknie wyboru, jeśli już jakiś był. */
  wlasny?: string;
  krycie?: number;
  wybierz: (kolor: string) => void;
  /** Kolor z okna wyboru: ma zostać wybrany i zapamiętany jako własny. */
  zmienWlasny: (kolor: string) => void;
};

export function WyborKoloru(props: Props) {
  const { etykieta, kolory, wybrany, wlasny, opis, poZatwierdzeniu, krycie = 100, wybierz, zmienWlasny } = props;
  const jestWybrany = (kolor: string) => wybrany !== undefined && tenSamKolor(kolor, wybrany);
  const spozaPalety = wybrany !== undefined && !kolory.some(({ kolor }) => jestWybrany(kolor));
  const oknoRef = useRef<HTMLInputElement>(null);
  const wOknie = wlasny ?? wybrany ?? "#000000";

  // Pole jest poza kontrolą Reacta, bo jego `onChange` woła się przy każdym ruchu w oknie, a nie po zatwierdzeniu.
  useEffect(() => {
    oknoRef.current!.value = wOknie;
  }, [wOknie]);
  useEffect(() => {
    const okno = oknoRef.current!;
    const zdarzenie = poZatwierdzeniu ? "change" : "input";
    const przekaz = () => zmienWlasny(okno.value);
    okno.addEventListener(zdarzenie, przekaz);
    return () => okno.removeEventListener(zdarzenie, przekaz);
  }, [poZatwierdzeniu, zmienWlasny]);

  return (
    <div className="kolory" role="group" aria-label={etykieta} aria-description={opis}>
      {kolory.map(({ nazwa, kolor }) => (
        <button key={nazwa} type="button" aria-label={nazwa} aria-pressed={jestWybrany(kolor)} onClick={() => wybierz(kolor)}>
          <span style={{ backgroundColor: zKryciem(kolor, krycie) }} />
        </button>
      ))}
      <label aria-current={spozaPalety || undefined}>
        <span>
          <span style={wlasny ? { backgroundColor: zKryciem(wlasny, krycie) } : undefined} />
        </span>
        <input
          ref={oknoRef}
          type="color"
          aria-label="Własny kolor"
          defaultValue={wOknie}
          onClick={(zdarzenie) => {
            // Zapamiętany, a niewybrany kolor wybieramy od razu. W innym razie przeglądarka otwiera okno wyboru.
            if (!wlasny || jestWybrany(wlasny)) return;
            zdarzenie.preventDefault();
            wybierz(wlasny);
          }}
        />
      </label>
    </div>
  );
}
