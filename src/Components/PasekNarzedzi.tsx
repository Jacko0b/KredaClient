/**
 * Pasek z narzędziami tablicy i panele przy nim: rysowania i kształtów, które otwierają i zamykają przyciski „Rysowanie”
 * i „Kształty”, oraz zaznaczenia, widoczny, gdy coś jest zaznaczone. Widać najwyżej jeden. Czy pasek stoi pionowo, czy leży
 * poziomo, decyduje style/_tablica.scss.
 */
import { Fragment, useEffect, useRef } from "react";
import type { NarzedzieRysowania, NazwaNarzedzia } from "../tablica/narzedzia";
import { PanelRysowania, type StanPanelu } from "./PanelRysowania";
import { PanelZaznaczenia, type StanZaznaczenia } from "./PanelZaznaczenia";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";
import { PrzyciskObrazu, type DodawanieZPaska } from "./PrzyciskObrazu";
import { czesciNarzedzia, NARZEDZIA, paski, rozneKolory, zKryciem, type NazwaPanelu } from "./wygladKresek";

/** „Rysowanie” i „Kształty” to po jednym przycisku dla kilku narzędzi. Które z nich rysuje, wybiera się w panelu. */
export type WyborWPasku = NazwaPanelu | Exclude<NazwaNarzedzia, NarzedzieRysowania>;

type Panele = Record<NazwaPanelu, StanPanelu>;
/** `panel` ma przycisk, który go otwiera. */
type Przycisk = { nazwa: string; ikona: string; wybor: WyborWPasku; panel?: NazwaPanelu };

const przyciski = ({ rysowanie, ksztalty }: Panele): Przycisk[] => [
  { nazwa: "Zaznaczanie", ikona: "/cursor.svg", wybor: "zaznaczanie" },
  { nazwa: "Łapka", ikona: "/Hand.svg", wybor: "lapka" },
  { nazwa: "Rysowanie", ikona: NARZEDZIA[rysowanie.wybrane].ikona, wybor: "rysowanie", panel: "rysowanie" },
  { nazwa: "Kształty", ikona: NARZEDZIA[ksztalty.wybrane].ikona, wybor: "ksztalty", panel: "ksztalty" },
  { nazwa: "Gumka", ikona: "/Rubber.svg", wybor: "gumka" },
  { nazwa: "Laser", ikona: "/laser.svg", wybor: "laser" },
];

type Props = DodawanieZPaska & {
  wybrane: WyborWPasku;
  wybierz: (wybor: WyborWPasku) => void;
  panele: Panele;
  /** Czy otwarty jest panel wybranego przycisku. */
  panelOtwarty: boolean;
  pokazPanel: (otwarty: boolean) => void;
  /** Kolor mojego śladu lasera. Przed wejściem na tablicę nie jest znany. */
  kolorLasera?: string;
  /** Dla panelu zaznaczenia. Podane tylko wtedy, gdy coś jest zaznaczone. */
  zaznaczenie?: StanZaznaczenia;
};

/** Kolory tego, co powstanie: obrys, potem wypełnienie, tylko włączone. */
function paskiStylu({ wybrane, styl }: StanPanelu) {
  const { kolor, wypelnienie } = czesciNarzedzia(wybrane, styl);
  return paski(rozneKolory([kolor, wypelnienie]).map((czesc) => zKryciem(czesc, styl.krycie)));
}

export function PasekNarzedzi({
  wybrane, wybierz, panele, panelOtwarty, pokazPanel, kolorLasera, zaznaczenie, dodajObrazy, obrazRef,
}: Props) {
  /** Wybrany przycisk, jeśli ma panel. */
  const otwierajacyRef = useRef<HTMLButtonElement>(null);
  const zaznaczanieRef = useRef<HTMLButtonElement>(null);

  // Na oknie, bo po kliknięciu tła panelu fokus nie jest na żadnym przycisku.
  useEffect(() => {
    if (!panelOtwarty) return;
    const zamknijEscapem = ({ key, target }: KeyboardEvent) => {
      // Escape w oknie dialogowym zamyka tylko to okno.
      if (key !== "Escape" || (target instanceof Element && target.closest("dialog"))) return;
      pokazPanel(false);
      otwierajacyRef.current!.focus();
    };
    window.addEventListener("keydown", zamknijEscapem);
    return () => window.removeEventListener("keydown", zamknijEscapem);
  }, [panelOtwarty, pokazPanel]);

  return (
    <div className="panel pasek-narzedzi" role="group" aria-label="Narzędzia">
      {przyciski(panele).map(({ nazwa, ikona, wybor, panel }) => {
        const wybrany = wybor === wybrane;
        const otwarty = panel !== undefined && wybrany && panelOtwarty;
        const zaznacza = wybor === "zaznaczanie";
        const kolor = panel ? paskiStylu(panele[panel]) : wybor === "laser" ? kolorLasera : undefined;
        let ref;
        if (panel && wybrany) ref = otwierajacyRef;
        else if (zaznacza) ref = zaznaczanieRef;
        return (
          <Fragment key={nazwa}>
            <PrzyciskNarzedzia
              ref={ref}
              nazwa={nazwa}
              ikona={ikona}
              kolor={kolor}
              wybrany={wybrany}
              rozwiniety={panel ? otwarty : undefined}
              onClick={() => {
                wybierz(wybor);
                pokazPanel(panel !== undefined && !otwarty);
              }}
            />
            {/* Panele stoją zaraz za swoim przyciskiem, żeby klawisz Tab szedł z niego do panelu. */}
            {otwarty && <PanelRysowania panel={panel} {...panele[panel]} />}
            {zaznacza && zaznaczenie && (
              <PanelZaznaczenia
                {...zaznaczenie}
                powrotFokusu={zaznaczanieRef}
                styl={panele.ksztalty.styl}
                zmienStyl={panele.ksztalty.zmienStyl}
              />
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
