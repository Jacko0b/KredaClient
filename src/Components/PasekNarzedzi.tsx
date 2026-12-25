/**
 * Pasek z narzędziami tablicy, a przy Ołówku wybór koloru, który otwiera i zamyka. Czy pasek stoi pionowo, czy leży
 * poziomo, decyduje App.scss.
 */
import { Fragment, useEffect, useRef } from "react";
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
  koloryOtwarte: boolean;
  pokazKolory: (otwarte: boolean) => void;
};

export function PasekNarzedzi(props: Props) {
  const { wybrane, wybierzNarzedzie, wybranyStyl, wybierzStyl, koloryOtwarte, pokazKolory } = props;
  const olowekRef = useRef<HTMLButtonElement>(null);

  // Na oknie, bo po kliknięciu tła panelu fokus nie jest na żadnym przycisku.
  useEffect(() => {
    if (!koloryOtwarte) return;
    const zamknijEscapem = ({ key, target }: KeyboardEvent) => {
      // Escape w oknie dialogowym zamyka tylko to okno.
      if (key !== "Escape" || (target instanceof Element && target.closest("dialog"))) return;
      pokazKolory(false);
      olowekRef.current!.focus();
    };
    window.addEventListener("keydown", zamknijEscapem);
    return () => window.removeEventListener("keydown", zamknijEscapem);
  }, [koloryOtwarte, pokazKolory]);

  return (
    <div className="panel pasek-narzedzi" role="group" aria-label="Narzędzia">
      {PRZYCISKI.map(({ nazwa, ikona, narzedzie }) => {
        const olowek = narzedzie === "olowek";
        return (
          <Fragment key={nazwa}>
            <PrzyciskNarzedzia
              ref={olowek ? olowekRef : undefined}
              nazwa={nazwa}
              ikona={ikona}
              wybrany={narzedzie === wybrane}
              rozwiniety={olowek ? koloryOtwarte : undefined}
              disabled={!narzedzie}
              onClick={() => {
                if (!narzedzie) return;
                wybierzNarzedzie(narzedzie);
                // Otwarty panel oznacza aktywny Ołówek, więc ponowne naciśnięcie go zamyka.
                pokazKolory(olowek && !koloryOtwarte);
              }}
            />
            {/* Zaraz za Ołówkiem, żeby klawisz Tab szedł z niego do próbek. */}
            {olowek && koloryOtwarte && <WyborKoloru wybrany={wybranyStyl} wybierz={wybierzStyl} />}
          </Fragment>
        );
      })}
    </div>
  );
}
