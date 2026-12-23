/** Wybór koloru ołówka: próbki z nazwami. Kiedy je widać, decyduje App.scss. */
import type { Styl } from "../tablica/rodzaje/kreska";
import { KOLORY } from "./kolory";

type Props = { wybrany: Styl; wybierz: (styl: Styl) => void };

export function WyborKoloru({ wybrany, wybierz }: Props) {
  return (
    <div id="Panel">
      <div id="Colors">
        {KOLORY.map(({ nazwa, styl }) => (
          <button
            key={nazwa}
            type="button"
            aria-label={nazwa}
            aria-pressed={styl === wybrany}
            style={{ backgroundColor: `color-mix(in srgb, ${styl.kolor} ${styl.krycie}%, transparent)` }}
            onClick={() => wybierz(styl)}
          />
        ))}
      </div>
    </div>
  );
}
