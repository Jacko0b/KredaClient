/**
 * Ekran tablicy: układa miejsce na płótno, nazwę, panel osób i paski narzędzi oraz pamięta wybór narzędzia i style.
 * Rysowanie i rozmowę z serwerem prowadzi useTablica.
 */
import { useCallback, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { KoniecRozmowy } from "../polaczenie/rozmowa";
import type { OpisTablicy } from "../polaczenie/tablice";
import { kolorOsoby } from "../tablica/koloryOsob";
import type { NarzedzieRysowania } from "../tablica/narzedzia";
import { CofnijPonow } from "./CofnijPonow";
import { KartaWysylania } from "./KartaWysylania";
import { Komunikat } from "./Komunikat";
import { NazwaTablicy } from "./NazwaTablicy";
import { Nawigacja } from "./Nawigacja";
import { PanelOsob } from "./PanelOsob";
import { PasekNarzedzi, type WyborWPasku } from "./PasekNarzedzi";
import { odczytajStyle, zapiszStyle, type Ustawienia } from "./ustawieniaRysowania";
import { UpuszczanieObrazow } from "./UpuszczanieObrazow";
import { useTablica } from "./useTablica";
import { Zapros } from "./Zapros";

interface WhiteboardProps extends OpisTablicy {
  id: string;
  /** Musi być stała między odświeżeniami. */
  poKoncu: (koniec: KoniecRozmowy) => void;
  /** Musi być stała między odświeżeniami. */
  poNazwie: (nazwa: string) => void;
  zapiszNazwe: (nazwa: string) => Promise<void>;
}

export function Whiteboard({ id, nazwa, rola, nick, ostatniWidok, poKoncu, poNazwie, zapiszNazwe }: WhiteboardProps) {
  const [wybrane, setWybrane] = useState<WyborWPasku>("rysowanie");
  const [rysujace, setRysujace] = useState<NarzedzieRysowania>("olowek");
  const [style, setStyle] = useState(odczytajStyle);
  const [panelOtwarty, setPanelOtwarty] = useState(false);

  const narzedzie = wybrane === "rysowanie" ? rysujace : wybrane;
  const styl = style[rysujace];
  const wlasciciel = rola === "wlasciciel";

  const poZaznaczeniu = useCallback(() => {
    setWybrane("zaznaczanie");
    setPanelOtwarty(false);
  }, []);

  /** Przy zamkniętym panelu stanu nie ruszamy, bo nawet ustawienie tej samej wartości potrafi wyrenderować ekran od nowa. */
  const zamknijPanel = () => {
    if (panelOtwarty) setPanelOtwarty(false);
    return panelOtwarty;
  };

  const tablica = useTablica({
    id, nick, ostatniWidok, poKoncu, poNazwie, poZaznaczeniu, narzedzie, styl, zamknijOtwarte: zamknijPanel,
  });
  const { mojKolor } = tablica.stan;
  const { obrazy } = tablica;
  const obrazRef = useRef<HTMLButtonElement>(null);

  const zamknijBladObrazu = () => {
    obrazy.zamknijBlad();
    obrazRef.current!.focus(); // przycisk z fokusem znika razem z komunikatem
  };

  const zmienStyl = (nowy: Ustawienia) => {
    const nowe = { ...style, [rysujace]: nowy };
    setStyle(nowe);
    zapiszStyle(nowe);
  };

  return (
    <div id="Board" ref={tablica.ekranRef}>
      <div className="gorny-pasek">
        <Header>
          {/* Otwarty panel rysowania zamykałby Escape razem z polem nazwy. */}
          <NazwaTablicy nazwa={nazwa} zapisz={zapiszNazwe} poRozpoczeciu={() => setPanelOtwarty(false)} />
          <CofnijPonow
            moznaCofnac={tablica.moznaCofnac}
            moznaPonowic={tablica.moznaPonowic}
            cofnij={tablica.cofnij}
            ponow={tablica.ponow}
          />
        </Header>
        {wlasciciel && <Zapros tablica={id} className="przycisk glowny zapros">Zaproś</Zapros>}
      </div>
      <PanelOsob
        tablica={id}
        wlasciciel={wlasciciel}
        stan={tablica.stan}
        przejdzDoOsoby={tablica.przejdzDoOsoby}
        podazajZa={tablica.podazajZa}
        polaczPonownie={tablica.polaczPonownie}
      >
        <KartaWysylania stan={obrazy.stan} anuluj={obrazy.anuluj} powrotFokusu={obrazRef} />
        {obrazy.stan.blad && <Komunikat rodzaj="blad" zamknij={zamknijBladObrazu}>{obrazy.stan.blad}</Komunikat>}
      </PanelOsob>
      <div ref={tablica.kontenerRef} className={`plotno ${narzedzie}`} />
      <PasekNarzedzi
        wybrane={wybrane}
        wybierz={setWybrane}
        rysowanie={{
          wybrane: rysujace,
          wybierz: setRysujace,
          styl,
          zmienStyl,
        }}
        panelOtwarty={panelOtwarty}
        pokazPanel={setPanelOtwarty}
        naZaznaczeniu={tablica.zaznaczono ? tablica.naZaznaczeniu : undefined}
        kolorLasera={mojKolor === undefined ? undefined : kolorOsoby(mojKolor)}
        dodajObrazy={obrazy.dodajObrazy}
        obrazRef={obrazRef}
      />
      <Nawigacja
        procent={tablica.procent}
        przybliz={tablica.przybliz}
        moznaWrocic={tablica.moznaWrocic}
        wroc={tablica.wroc}
      />
      <UpuszczanieObrazow dodajObrazy={obrazy.dodajObrazy} />
    </div>
  );
}

function Header({ children }: { children: ReactNode }) {
  return (
    <div id="Header">
      <Link to="/" aria-label="Moje tablice">
        <img src="/logo_1.svg" alt="" />
      </Link>
      {children}
    </div>
  );
}
