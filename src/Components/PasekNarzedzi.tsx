/**
 * Pasek z narzędziami tablicy i dwa panele przy nim: rysowania, który otwiera i zamyka przycisk „Rysowanie”, oraz
 * zaznaczenia, widoczny, gdy coś jest zaznaczone. Czy pasek stoi pionowo, czy leży poziomo, decyduje style/_tablica.scss.
 */
import { Fragment, useEffect, useRef } from "react";
import type { NarzedzieRysowania, NazwaNarzedzia } from "../tablica/narzedzia";
import { PanelRysowania, type Rysowanie } from "./PanelRysowania";
import { PanelZaznaczenia, type NaZaznaczeniu } from "./PanelZaznaczenia";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";
import { PrzyciskObrazu, type DodawanieZPaska } from "./PrzyciskObrazu";
import { IKONY_RYSOWANIA, zKryciem } from "./wygladKresek";

/** „Rysowanie” to jeden przycisk dla wszystkich narzędzi rysowania. Które z nich rysuje, wybiera się w panelu. */
export type WyborWPasku = "rysowanie" | Exclude<NazwaNarzedzia, NarzedzieRysowania>;

const narzedzia = (ikonaRysowania: string): { nazwa: string; ikona: string; wybor: WyborWPasku }[] => [
  { nazwa: "Zaznaczanie", ikona: "/cursor.svg", wybor: "zaznaczanie" },
  { nazwa: "Łapka", ikona: "/Hand.svg", wybor: "lapka" },
  { nazwa: "Rysowanie", ikona: ikonaRysowania, wybor: "rysowanie" },
  { nazwa: "Gumka", ikona: "/Rubber.svg", wybor: "gumka" },
  { nazwa: "Laser", ikona: "/laser.svg", wybor: "laser" },
];

type Props = DodawanieZPaska & {
  wybrane: WyborWPasku;
  wybierz: (wybor: WyborWPasku) => void;
  rysowanie: Rysowanie;
  panelOtwarty: boolean;
  pokazPanel: (otwarty: boolean) => void;
  /** Kolor mojego śladu lasera. Przed wejściem na tablicę nie jest znany. */
  kolorLasera?: string;
  /** Działania dla panelu zaznaczenia. Podane tylko wtedy, gdy coś jest zaznaczone. */
  naZaznaczeniu?: NaZaznaczeniu;
};

export function PasekNarzedzi({
  wybrane, wybierz, rysowanie, panelOtwarty, pokazPanel, kolorLasera, naZaznaczeniu, dodajObrazy, obrazRef,
}: Props) {
  const rysowanieRef = useRef<HTMLButtonElement>(null);
  const zaznaczanieRef = useRef<HTMLButtonElement>(null);

  // Na oknie, bo po kliknięciu tła panelu fokus nie jest na żadnym przycisku.
  useEffect(() => {
    if (!panelOtwarty) return;
    const zamknijEscapem = ({ key, target }: KeyboardEvent) => {
      // Escape w oknie dialogowym zamyka tylko to okno.
      if (key !== "Escape" || (target instanceof Element && target.closest("dialog"))) return;
      pokazPanel(false);
      rysowanieRef.current!.focus();
    };
    window.addEventListener("keydown", zamknijEscapem);
    return () => window.removeEventListener("keydown", zamknijEscapem);
  }, [panelOtwarty, pokazPanel]);

  return (
    <div className="panel pasek-narzedzi" role="group" aria-label="Narzędzia">
      {narzedzia(IKONY_RYSOWANIA[rysowanie.wybrane]).map(({ nazwa, ikona, wybor }) => {
        const otwieraPanel = wybor === "rysowanie";
        const zaznacza = wybor === "zaznaczanie";
        const kolor = otwieraPanel
          ? zKryciem(rysowanie.styl.kolor, rysowanie.styl.krycie)
          : wybor === "laser" ? kolorLasera : undefined;
        let ref;
        if (otwieraPanel) ref = rysowanieRef;
        else if (zaznacza) ref = zaznaczanieRef;
        return (
          <Fragment key={nazwa}>
            <PrzyciskNarzedzia
              ref={ref}
              nazwa={nazwa}
              ikona={ikona}
              kolor={kolor}
              wybrany={wybor === wybrane}
              rozwiniety={otwieraPanel ? panelOtwarty : undefined}
              onClick={() => {
                wybierz(wybor);
                // Otwarty panel oznacza aktywne „Rysowanie”, więc ponowne naciśnięcie go zamyka.
                pokazPanel(otwieraPanel && !panelOtwarty);
              }}
            />
            {/* Panele stoją zaraz za swoim przyciskiem, żeby klawisz Tab szedł z niego do panelu. */}
            {otwieraPanel && panelOtwarty && <PanelRysowania {...rysowanie} />}
            {zaznacza && naZaznaczeniu && (
              <PanelZaznaczenia naZaznaczeniu={naZaznaczeniu} powrotFokusu={zaznaczanieRef} />
            )}
          </Fragment>
        );
      })}
      <PrzyciskObrazu dodajObrazy={dodajObrazy} obrazRef={obrazRef} />
      {/* Czeka na swoje zadanie. */}
      <PrzyciskNarzedzia nazwa="Tekst" ikona="/Text.svg" wybrany={false} disabled onClick={() => {}} />
    </div>
  );
}
