/** Wybór koloru: próbki z palety i „Własny kolor”, pokazane z takim kryciem, z jakim będą użyte. */
import { zKryciem } from "./wygladKresek";

type Props = {
  etykieta: string;
  kolory: { nazwa: string; kolor: string }[];
  /** W zapisie #rrggbb. */
  wybrany: string;
  krycie?: number;
  wybierz: (kolor: string) => void;
};

export function WyborKoloru({ etykieta, kolory, wybrany, krycie = 100, wybierz }: Props) {
  const jestWybrany = (kolor: string) => kolor.toLowerCase() === wybrany.toLowerCase();
  const wlasny = !kolory.some(({ kolor }) => jestWybrany(kolor));
  return (
    <div className="kolory" role="group" aria-label={etykieta}>
      {kolory.map(({ nazwa, kolor }) => (
        <button key={nazwa} type="button" aria-label={nazwa} aria-pressed={jestWybrany(kolor)} onClick={() => wybierz(kolor)}>
          <span style={{ backgroundColor: zKryciem(kolor, krycie) }} />
        </button>
      ))}
      <label aria-current={wlasny || undefined}>
        <span>
          <span style={wlasny ? { backgroundColor: zKryciem(wybrany, krycie) } : undefined} />
        </span>
        <input type="color" aria-label="Własny kolor" value={wybrany} onChange={(zdarzenie) => wybierz(zdarzenie.target.value)} />
      </label>
    </div>
  );
}
