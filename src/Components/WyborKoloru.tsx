/** Wybór koloru ołówka: próbki z nazwami. Istnieje tylko wtedy, gdy jest otwarty. */
import type { Styl } from "../tablica/rodzaje/kreska";
import { KOLORY } from "./kolory";

type Props = { wybrany: Styl; wybierz: (styl: Styl) => void };

export function WyborKoloru({ wybrany, wybierz }: Props) {
  return (
    <div className="panel kolory" role="group" aria-label="Kolor ołówka">
      {KOLORY.map(({ nazwa, styl }) => (
        <button key={nazwa} type="button" aria-label={nazwa} aria-pressed={styl === wybrany} onClick={() => wybierz(styl)}>
          <span style={{ backgroundColor: `color-mix(in srgb, ${styl.kolor} ${styl.krycie}%, transparent)` }} />
        </button>
      ))}
    </div>
  );
}
