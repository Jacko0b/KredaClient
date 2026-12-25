/**
 * Ekran tablicy: miejsce na płótno, panel z nazwą, obecność i paski narzędzi. Łączy rysowanie z src/tablica z rozmową
 * z serwerem z src/polaczenie.
 */
import { useRef, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { STAN_POCZATKOWY, utworzRozmowe, type KoniecRozmowy, type Rozmowa } from "../polaczenie/rozmowa";
import type { OpisTablicy } from "../polaczenie/tablice";
import { Elementy } from "../tablica/elementy";
import type { NarzedzieRysowania } from "../tablica/narzedzia";
import { utworzPlotno, type Plotno } from "../tablica/plotno";
import { Obecnosc } from "./Obecnosc";
import { PasekNarzedzi, type WyborWPasku } from "./PasekNarzedzi";
import { Przyblizanie } from "./Przyblizanie";
import { STYLE_POCZATKOWE } from "./wygladKresek";
import { Zapros } from "./Zapros";

interface WhiteboardProps extends OpisTablicy {
  id: string;
  /** Musi być stała między odświeżeniami. */
  poKoncu: (koniec: KoniecRozmowy) => void;
}

function Whiteboard({ id, nazwa, rola, nick, poKoncu }: WhiteboardProps) {
  const tablicaRef = useRef<HTMLDivElement>(null);
  const kontenerRef = useRef<HTMLDivElement>(null);
  const plotnoRef = useRef<Plotno | null>(null);
  const rozmowaRef = useRef<Rozmowa | null>(null);
  const [wybrane, setWybrane] = useState<WyborWPasku>("rysowanie");
  const [rysujace, setRysujace] = useState<NarzedzieRysowania>("olowek");
  const [style, setStyle] = useState(STYLE_POCZATKOWE);
  const [panelOtwarty, setPanelOtwarty] = useState(false);
  const [procent, setProcent] = useState(100);
  const [stan, setStan] = useState(STAN_POCZATKOWY);

  const narzedzie = wybrane === "rysowanie" ? rysujace : wybrane;
  const styl = style[rysujace];

  useEffect(() => {
    const elementy = new Elementy();
    const rozmowa = utworzRozmowe(id, nick, elementy, {
      poStanie: setStan,
      poKoncu,
      poRuchuInnych: (kreski, zmieniony) => plotno.pokazRuchInnych(kreski, zmieniony),
    });
    const plotno = utworzPlotno(kontenerRef.current!, elementy, {
      wykonaj: rozmowa.wykonaj,
      poRuchu: rozmowa.pokazRuch,
      poWidoku: rozmowa.patrzNa,
      poProcencie: setProcent,
    });
    plotnoRef.current = plotno;
    rozmowaRef.current = rozmowa;
    return () => {
      plotno.usun();
      rozmowa.zakoncz();
    };
  }, [id, nick, poKoncu]);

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
      <Obecnosc stan={stan} polaczPonownie={() => rozmowaRef.current?.polaczPonownie()} />
      {/* Naciśnięcie nie jest zatrzymywane, więc to samo zaczyna kreskę. Przy zamkniętym panelu stanu nie ruszamy,
          bo nawet ustawienie tej samej wartości potrafi wyrenderować ekran od nowa. */}
      <div
        ref={kontenerRef}
        className={`plotno ${narzedzie}`}
        onPointerDown={() => panelOtwarty && setPanelOtwarty(false)}
      />
      <PasekNarzedzi
        wybrane={wybrane}
        wybierz={setWybrane}
        rysowanie={{
          wybrane: rysujace,
          wybierz: setRysujace,
          styl,
          zmienStyl: (nowy) => setStyle({ ...style, [rysujace]: nowy }),
        }}
        panelOtwarty={panelOtwarty}
        pokazPanel={setPanelOtwarty}
      />
      <Przyblizanie procent={procent} przybliz={(kierunek) => plotnoRef.current?.przyblizKrokiem(kierunek)} />
    </div>
  );
}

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

export default Whiteboard;
