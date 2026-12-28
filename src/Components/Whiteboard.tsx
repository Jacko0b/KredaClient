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
import type { BladPisania } from "../tablica/pisanie";
import { CofnijPonow } from "./CofnijPonow";
import { KartaWysylania } from "./KartaWysylania";
import { Komunikat } from "./Komunikat";
import { NazwaTablicy } from "./NazwaTablicy";
import { Nawigacja } from "./Nawigacja";
import { PanelOsob } from "./PanelOsob";
import type { StanPanelu } from "./PanelRysowania";
import { PasekNarzedzi, type WyborWPasku } from "./PasekNarzedzi";
import { odczytajStyle, zapiszStyle } from "./ustawieniaRysowania";
import { UpuszczanieObrazow } from "./UpuszczanieObrazow";
import { useTablica } from "./useTablica";
import { NARZEDZIA, type NazwaPanelu } from "./wygladKresek";
import { Zapros } from "./Zapros";

const ZDANIA_BLEDU_PISANIA: Record<BladPisania, string> = {
  wczytywanie: "Nie udało się wczytać pola tekstowego. Sprawdź połączenie i kliknij jeszcze raz.",
  zaDlugi: "Tekst może mieć najwyżej 10 000 znaków.",
};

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
  const [wPanelach, setWPanelach] = useState<Record<NazwaPanelu, NarzedzieRysowania>>({
    rysowanie: "olowek",
    ksztalty: "prostokat",
  });
  const [style, setStyle] = useState(odczytajStyle);
  const [panelOtwarty, setPanelOtwarty] = useState(false);

  const narzedzie = wybrane === "rysowanie" || wybrane === "ksztalty" ? wPanelach[wybrane] : wybrane;
  const panele = { rysowanie: stanPanelu("rysowanie"), ksztalty: stanPanelu("ksztalty") };
  const { styl } = wybrane === "ksztalty" ? panele.ksztalty : panele.rysowanie; // narzędzia bez panelu go nie używają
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

  const wybranyRef = useRef<HTMLButtonElement>(null);
  const oddajFokus = useCallback(() => wybranyRef.current!.focus(), []);
  const tablica = useTablica({
    id, nick, ostatniWidok, poKoncu, poNazwie, poZaznaczeniu, narzedzie, styl, zamknijOtwarte: zamknijPanel,
    oddajFokus,
  });
  const { mojKolor } = tablica.stan;
  const { obrazy, bladPisania } = tablica;
  const obrazRef = useRef<HTMLButtonElement>(null);

  const zamknijBladObrazu = () => {
    obrazy.zamknijBlad();
    obrazRef.current!.focus(); // przycisk z fokusem znika razem z komunikatem
  };

  const zamknijBladPisania = () => {
    tablica.zamknijBladPisania();
    oddajFokus(); // jak wyżej
  };

  function stanPanelu(panel: NazwaPanelu): StanPanelu {
    const nazwaStylu = NARZEDZIA[wPanelach[panel]].styl;
    return {
      wybrane: wPanelach[panel],
      wybierz: (narzedzie) => setWPanelach({ ...wPanelach, [panel]: narzedzie }),
      styl: style[nazwaStylu],
      zmienStyl: (nowy) => {
        const nowe = { ...style, [nazwaStylu]: nowy };
        setStyle(nowe);
        zapiszStyle(nowe);
      },
    };
  }

  return (
    <div id="Board" ref={tablica.ekranRef}>
      <div className="gorny-pasek">
        <Header>
          {/* Panel otwarty przy pasku zamykałby Escape razem z polem nazwy. */}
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
        {bladPisania && (
          <Komunikat rodzaj="blad" zamknij={zamknijBladPisania}>{ZDANIA_BLEDU_PISANIA[bladPisania]}</Komunikat>
        )}
      </PanelOsob>
      <div ref={tablica.kontenerRef} className={`plotno ${narzedzie}`} />
      <PasekNarzedzi
        wybrane={wybrane}
        wybierz={setWybrane}
        wybranyRef={wybranyRef}
        panele={panele}
        panelOtwarty={panelOtwarty}
        pokazPanel={setPanelOtwarty}
        zaznaczenie={tablica.zaznaczenie}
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
