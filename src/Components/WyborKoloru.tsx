/** Wybór koloru: próbki z palety i „Własny kolor”, pokazane z takim kryciem, z jakim będą użyte. */
import { tenSamKolor, zKryciem } from "./wygladKresek";

type Props = {
  etykieta: string;
  kolory: { nazwa: string; kolor: string }[];
  /** W zapisie #rrggbb. */
  wybrany: string;
  /** Ostatni kolor ustawiony w oknie wyboru, jeśli już jakiś był. */
  wlasny?: string;
  krycie?: number;
  wybierz: (kolor: string) => void;
  /** Kolor z okna wyboru: ma zostać wybrany i zapamiętany jako własny. */
  zmienWlasny: (kolor: string) => void;
};

export function WyborKoloru({ etykieta, kolory, wybrany, wlasny, krycie = 100, wybierz, zmienWlasny }: Props) {
  const jestWybrany = (kolor: string) => tenSamKolor(kolor, wybrany);
  const spozaPalety = !kolory.some(({ kolor }) => jestWybrany(kolor));
  return (
    <div className="kolory" role="group" aria-label={etykieta}>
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
          type="color"
          aria-label="Własny kolor"
          value={wlasny ?? wybrany}
          onClick={(zdarzenie) => {
            // Zapamiętany, a niewybrany kolor wybieramy od razu. W innym razie przeglądarka otwiera okno wyboru.
            if (!wlasny || jestWybrany(wlasny)) return;
            zdarzenie.preventDefault();
            wybierz(wlasny);
          }}
          onChange={(zdarzenie) => zmienWlasny(zdarzenie.target.value)}
        />
      </label>
    </div>
  );
}
