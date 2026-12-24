/** Ekran tablicy: miejsce na płótno, panel z nazwą i paski narzędzi. Samo rysowanie jest w src/tablica. */
import { useRef, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Rola } from "../polaczenie/tablice";
import type { NazwaNarzedzia } from "../tablica/narzedzia";
import { utworzPlotno, type Plotno } from "../tablica/plotno";
import type { Styl } from "../tablica/rodzaje/kreska";
import { KOLORY } from "./kolory";
import { Przyblizanie } from "./Przyblizanie";
import { WyborKoloru } from "./WyborKoloru";
import { Zapros } from "./Zapros";

function Whiteboard({ id, nazwa, rola }: { id: string; nazwa: string; rola: Rola }) {
  const tablicaRef = useRef<HTMLDivElement>(null);
  const kontenerRef = useRef<HTMLDivElement>(null);
  const plotnoRef = useRef<Plotno | null>(null);
  const [narzedzie, setNarzedzie] = useState<NazwaNarzedzia>("olowek");
  const [styl, setStyl] = useState(KOLORY[0].styl);
  const [procent, setProcent] = useState(100);

  useEffect(() => {
    const plotno = utworzPlotno(kontenerRef.current!, { poProcencie: setProcent });
    plotnoRef.current = plotno;
    return () => plotno.usun();
  }, []);

  useEffect(() => {
    plotnoRef.current?.wybierz(narzedzie, styl);
  }, [narzedzie, styl]);

  // Kółko z Ctrl lub Cmd nad panelami powiększałoby całą stronę. `onWheel` z Reacta nie może tego zatrzymać.
  useEffect(() => {
    const zatrzymajPowiekszanie = (zdarzenie: WheelEvent) => {
      if (zdarzenie.ctrlKey || zdarzenie.metaKey) zdarzenie.preventDefault();
    };
    const tablica = tablicaRef.current!;
    tablica.addEventListener("wheel", zatrzymajPowiekszanie, { passive: false });
    return () => tablica.removeEventListener("wheel", zatrzymajPowiekszanie);
  }, []);

  return (
    <div id="Board" ref={tablicaRef}>
      <div className="gorny-pasek">
        <Header nazwa={nazwa} />
        {rola === "wlasciciel" && <Zapros tablica={id} />}
      </div>
      <div ref={kontenerRef} className={`plotno ${narzedzie}`} />
      <Footer
        wybrane={narzedzie}
        wybierzNarzedzie={setNarzedzie}
        wybranyStyl={styl}
        wybierzStyl={setStyl}
        />
      <Przyblizanie procent={procent} przybliz={(kierunek) => plotnoRef.current?.przyblizKrokiem(kierunek)} />
    </div>
  );
}

type FooterProps = {
  wybrane: NazwaNarzedzia;
  wybierzNarzedzie: (narzedzie: NazwaNarzedzia) => void;
  wybranyStyl: Styl;
  wybierzStyl: (styl: Styl) => void;
};

function Header({ nazwa }: { nazwa: string }) {
  return (
    <div id="Header">
      <Link to="/" aria-label="Moje tablice">
        <img src="/logo_1.svg" alt="" />
      </Link>
      <h1>{nazwa}</h1>
    </div>
  );
}

// Przycisk bez narzędzia czeka na swoje zadanie i nie daje się wybrać.
const PRZYCISKI: { nazwa: string; ikona: string; narzedzie?: NazwaNarzedzia }[] = [
  { nazwa: "Zaznaczanie", ikona: "/cursor.svg" },
  { nazwa: "Łapka", ikona: "/Hand.svg", narzedzie: "lapka" },
  { nazwa: "Ołówek", ikona: "/pencil.svg", narzedzie: "olowek" },
  { nazwa: "Gumka", ikona: "/Rubber.svg", narzedzie: "gumka" },
  { nazwa: "Obraz", ikona: "/image.svg" },
  { nazwa: "Tekst", ikona: "/Text.svg" },
];

function Footer({ wybrane, wybierzNarzedzie, wybranyStyl, wybierzStyl }: FooterProps) {
  return (
    <div id="Footer">
      <div id="PencilBox">
        {PRZYCISKI.map(({ nazwa, ikona, narzedzie }) => {
          const przycisk = (
            <button
              key={nazwa}
              type="button"
              aria-label={nazwa}
              aria-pressed={narzedzie === wybrane}
              disabled={!narzedzie}
              onClick={() => narzedzie && wybierzNarzedzie(narzedzie)}
            >
              <img src={ikona} alt="" />
            </button>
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
    </div>
  );
}

export default Whiteboard;
