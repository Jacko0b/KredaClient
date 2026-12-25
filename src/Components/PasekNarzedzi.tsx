/** Pasek z narzędziami tablicy, a przy Ołówku wybór koloru. Czy stoi pionowo, czy leży poziomo, decyduje App.scss. */
import type { NazwaNarzedzia } from "../tablica/narzedzia";
import type { Styl } from "../tablica/rodzaje/kreska";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";
import { WyborKoloru } from "./WyborKoloru";

// Przycisk bez narzędzia czeka na swoje zadanie i nie daje się wybrać.
const PRZYCISKI: { nazwa: string; ikona: string; narzedzie?: NazwaNarzedzia }[] = [
  { nazwa: "Zaznaczanie", ikona: "/cursor.svg" },
  { nazwa: "Łapka", ikona: "/Hand.svg", narzedzie: "lapka" },
  { nazwa: "Ołówek", ikona: "/pencil.svg", narzedzie: "olowek" },
  { nazwa: "Gumka", ikona: "/Rubber.svg", narzedzie: "gumka" },
  { nazwa: "Obraz", ikona: "/image.svg" },
  { nazwa: "Tekst", ikona: "/Text.svg" },
];

type Props = {
  wybrane: NazwaNarzedzia;
  wybierzNarzedzie: (narzedzie: NazwaNarzedzia) => void;
  wybranyStyl: Styl;
  wybierzStyl: (styl: Styl) => void;
};

export function PasekNarzedzi({ wybrane, wybierzNarzedzie, wybranyStyl, wybierzStyl }: Props) {
  return (
    <div className="panel pasek-narzedzi" role="group" aria-label="Narzędzia">
      {PRZYCISKI.map(({ nazwa, ikona, narzedzie }) => {
        const przycisk = (
          <PrzyciskNarzedzia
            key={nazwa}
            nazwa={nazwa}
            ikona={ikona}
            wybrany={narzedzie === wybrane}
            disabled={!narzedzie}
            onClick={() => narzedzie && wybierzNarzedzie(narzedzie)}
          />
        );
        if (narzedzie !== "olowek") return przycisk;
        return (
          <div key={nazwa} className="pencil-container">
            {przycisk}
            {wybrane === "olowek" && <WyborKoloru wybrany={wybranyStyl} wybierz={wybierzStyl} />}
          </div>
        );
      })}
    </div>
  );
}
