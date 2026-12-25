/** Ekran tablicy: miejsce na płótno, panel z nazwą i paski narzędzi. Samo rysowanie jest w src/tablica. */
import { useRef, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Rola } from "../polaczenie/tablice";
import type { NazwaNarzedzia } from "../tablica/narzedzia";
import { utworzPlotno, type Plotno } from "../tablica/plotno";
import { KOLORY } from "./kolory";
import { PasekNarzedzi } from "./PasekNarzedzi";
import { Przyblizanie } from "./Przyblizanie";
import { Zapros } from "./Zapros";

function Whiteboard({ id, nazwa, rola }: { id: string; nazwa: string; rola: Rola }) {
  const tablicaRef = useRef<HTMLDivElement>(null);
  const kontenerRef = useRef<HTMLDivElement>(null);
  const plotnoRef = useRef<Plotno | null>(null);
  const [narzedzie, setNarzedzie] = useState<NazwaNarzedzia>("olowek");
  const [styl, setStyl] = useState(KOLORY[0].styl);
  const [koloryOtwarte, setKoloryOtwarte] = useState(false);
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
      {/* Naciśnięcie nie jest zatrzymywane, więc to samo zaczyna kreskę. Przy zamkniętych kolorach stanu nie ruszamy,
          bo nawet ustawienie tej samej wartości potrafi wyrenderować ekran od nowa. */}
      <div
        ref={kontenerRef}
        className={`plotno ${narzedzie}`}
        onPointerDown={() => koloryOtwarte && setKoloryOtwarte(false)}
      />
      <PasekNarzedzi
        wybrane={narzedzie}
        wybierzNarzedzie={setNarzedzie}
        wybranyStyl={styl}
        wybierzStyl={setStyl}
        koloryOtwarte={koloryOtwarte}
        pokazKolory={setKoloryOtwarte}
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
