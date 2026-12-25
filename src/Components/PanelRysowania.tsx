/** Panel rysowania: wybór Ołówka albo Zakreślacza oraz szerokość i kolor wybranego. Istnieje tylko, gdy jest otwarty. */
import type { NarzedzieRysowania } from "../tablica/narzedzia";
import type { Styl } from "../tablica/rodzaje/kreska";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";
import { WyborKoloru } from "./WyborKoloru";
import { IKONY_RYSOWANIA, KOLORY, SZEROKOSCI_ZAKRESLACZA } from "./wygladKresek";

const NARZEDZIA: { nazwa: string; narzedzie: NarzedzieRysowania }[] = [
  { nazwa: "Ołówek", narzedzie: "olowek" },
  { nazwa: "Zakreślacz", narzedzie: "zakreslacz" },
];

export type Rysowanie = {
  wybrane: NarzedzieRysowania;
  wybierz: (narzedzie: NarzedzieRysowania) => void;
  /** Styl wybranego narzędzia. */
  styl: Styl;
  zmienStyl: (styl: Styl) => void;
};

export function PanelRysowania({ wybrane, wybierz, styl, zmienStyl }: Rysowanie) {
  return (
    <div className="panel panel-rysowania" role="group" aria-label="Narzędzia rysowania">
      <div className="rzad">
        {NARZEDZIA.map(({ nazwa, narzedzie }) => (
          <PrzyciskNarzedzia
            key={nazwa}
            nazwa={nazwa}
            ikona={IKONY_RYSOWANIA[narzedzie]}
            wybrany={narzedzie === wybrane}
            onClick={() => wybierz(narzedzie)}
          />
        ))}
        {wybrane === "zakreslacz" && (
          <div className="szerokosci" role="group" aria-label="Szerokość zakreślacza">
            {SZEROKOSCI_ZAKRESLACZA.map(({ nazwa, grubosc, ikona }) => (
              <PrzyciskNarzedzia
                key={nazwa}
                nazwa={nazwa}
                ikona={ikona}
                wybrany={grubosc === styl.grubosc}
                onClick={() => zmienStyl({ ...styl, grubosc })}
              />
            ))}
          </div>
        )}
      </div>
      <WyborKoloru
        etykieta={wybrane === "zakreslacz" ? "Kolor zakreślacza" : "Kolor ołówka"}
        kolory={KOLORY[wybrane]}
        styl={styl}
        wybierz={(kolor) => zmienStyl({ ...styl, kolor })}
      />
    </div>
  );
}
