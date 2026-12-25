/** Wybór koloru kreski: próbki z nazwami, pokazane z takim kryciem, z jakim rysuje narzędzie. */
import type { Styl } from "../tablica/rodzaje/kreska";

type Props = {
  etykieta: string;
  kolory: { nazwa: string; kolor: string }[];
  styl: Styl;
  wybierz: (kolor: string) => void;
};

export function WyborKoloru({ etykieta, kolory, styl, wybierz }: Props) {
  return (
    <div className="kolory" role="group" aria-label={etykieta}>
      {kolory.map(({ nazwa, kolor }) => (
        <button
          key={nazwa}
          type="button"
          aria-label={nazwa}
          aria-pressed={kolor === styl.kolor}
          onClick={() => wybierz(kolor)}
        >
          <span style={{ backgroundColor: `color-mix(in srgb, ${kolor} ${styl.krycie}%, transparent)` }} />
        </button>
      ))}
    </div>
  );
}
