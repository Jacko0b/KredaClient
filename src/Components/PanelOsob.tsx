/**
 * Prawa strona tablicy: zwijana lista obecnych osób, a pod nią stan połączenia i komunikaty o błędach, których
 * zwinięcie listy nie chowa. Z listy przechodzi się do widoku osoby albo za nim podąża, a każdy członek kopiuje link
 * do tablicy. Właściciel też zaprasza i usuwa.
 */
import { useCallback, useRef, useState, type ReactNode } from "react";
import type { Osoba, StanRozmowy } from "../polaczenie/rozmowa";
import { usunCzlonka } from "../polaczenie/zaproszenia";
import { kolorOsoby } from "../tablica/koloryOsob";
import { KartaPodazania } from "./KartaPodazania";
import { Komunikat } from "./Komunikat";
import { KopiujLinkTablicy } from "./KopiujLinkTablicy";
import { MojNick } from "./MojNick";
import { OglaszaniePodazania } from "./OglaszaniePodazania";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";
import { StanPolaczenia } from "./StanPolaczenia";
import { WierszCzlonka } from "./WierszCzlonka";
import { Zapros } from "./Zapros";

// Ten sam próg co $pasek-pionowy w arkuszach. W mniejszym oknie lista zasłaniałaby za dużo tablicy.
const OKNO_Z_ROZWINIETA_LISTA = "(min-width: 600px) and (min-height: 480px)";
const miesciRozwinietaListe = () => matchMedia(OKNO_Z_ROZWINIETA_LISTA).matches;

const ZDANIA_ODRZUCENIA = {
  blad: "Nie udało się zapisać ostatniej zmiany.",
  zaDuza: "Za dużo elementów naraz, więc nic się nie zmieniło. Spróbuj z mniejszą częścią.",
};

interface PanelOsobProps {
  tablica: string;
  wlasciciel: boolean;
  stan: StanRozmowy;
  /** Zwraca false, gdy przejście się nie odbyło. */
  przejdzDoOsoby: (konto: number) => boolean;
  /** Null kończy podążanie. */
  podazajZa: (konto: number | null) => void;
  polaczPonownie: () => void;
  /** Karty i komunikaty innych części ekranu, które stają pod stanem połączenia. */
  children?: ReactNode;
}

export function PanelOsob({
  tablica, wlasciciel, stan, przejdzDoOsoby, podazajZa, polaczPonownie, children,
}: PanelOsobProps) {
  const { osoby, podazaZa, odrzucono } = stan;
  const prowadzacy = osoby.find(({ konto }) => konto === podazaZa);
  const [rozwiniety, setRozwiniety] = useState(miesciRozwinietaListe);
  const [bledyUsuwania, setBledyUsuwania] = useState(0); // liczba, bo pytania mogą być otwarte w kilku wierszach
  const naglowek = useRef<HTMLButtonElement>(null);
  const pokazBladUsuwania = useCallback(() => {
    setBledyUsuwania((ile) => ile + 1);
    return () => setBledyUsuwania((ile) => ile - 1);
  }, []);

  const odslonTablice = () => {
    if (miesciRozwinietaListe()) return;
    setRozwiniety(false);
    naglowek.current?.focus(); // przycisk z fokusem znika razem z listą
  };
  const przejdzIOdslon = (konto: number) => {
    if (przejdzDoOsoby(konto)) odslonTablice();
  };
  const podazajIOdslon = (konto: number) => {
    podazajZa(konto);
    odslonTablice();
  };

  const usun = async (konto: number) => {
    try {
      await usunCzlonka(tablica, konto);
    } catch {
      return false;
    }
    naglowek.current?.focus(); // wiersz z fokusem zaraz zniknie
    return true;
  };
  const zakonczPodazanie = () => {
    podazajZa(null);
    naglowek.current?.focus(); // karta z fokusem zaraz zniknie
  };

  return (
    <section className="osoby" aria-label="Osoby">
      <div className={rozwiniety ? "panel lista-osob rozwinieta" : "panel lista-osob"}>
        <button ref={naglowek} className="naglowek-osob" aria-expanded={rozwiniety} onClick={() => setRozwiniety(!rozwiniety)}>
          {osoby.length > 0 ? `Osoby: ${osoby.length}` : "Osoby"}
          <img src="/strzalka.svg" alt="" />
        </button>
        <div className="tresc-listy" hidden={!rozwiniety}>
          <ul>
            {osoby.map((osoba, i) => {
              if (i === 0) return <li key={osoba.konto}><Wizytowka osoba={osoba} ja /></li>;
              const podazam = osoba === prowadzacy;
              const wizytowka = (
                <InnaOsoba
                  osoba={osoba}
                  przejdz={() => przejdzIOdslon(osoba.konto)}
                  podazam={podazam}
                  przelaczPodazanie={() => (podazam ? podazajZa(null) : podazajIOdslon(osoba.konto))}
                />
              );
              if (!wlasciciel) return <li key={osoba.konto}>{wizytowka}</li>;
              return (
                <WierszCzlonka
                  key={osoba.konto}
                  nick={osoba.nick}
                  usun={() => usun(osoba.konto)}
                  pokazBlad={pokazBladUsuwania}
                  bladWidoczny={bledyUsuwania > 0}
                >
                  {(zapytaj) => (
                    <>
                      {wizytowka}
                      <button className="usun-osobe" aria-label={`Usuń: ${osoba.nick}`} onClick={zapytaj}>×</button>
                    </>
                  )}
                </WierszCzlonka>
              );
            })}
          </ul>
          {wlasciciel && <Zapros tablica={tablica} className="przycisk">Zaproś osobę</Zapros>}
          <KopiujLinkTablicy tablica={tablica} />
        </div>
      </div>
      {prowadzacy && !rozwiniety && <KartaPodazania nick={prowadzacy.nick} zakoncz={zakonczPodazanie} />}
      <StanPolaczenia stan={stan} polaczPonownie={polaczPonownie} />
      {children}
      {odrzucono && <Komunikat rodzaj="blad">{ZDANIA_ODRZUCENIA[odrzucono]}</Komunikat>}
      {bledyUsuwania > 0 && <Komunikat rodzaj="blad">Nie udało się usunąć osoby. Spróbuj ponownie.</Komunikat>}
      <OglaszaniePodazania nick={prowadzacy?.nick} />
    </section>
  );
}

interface InnaOsobaProps {
  osoba: Osoba;
  przejdz: () => void;
  podazam: boolean;
  przelaczPodazanie: () => void;
}

/** Przyciski do widoku osoby i do podążania za nim, a dopóki nie wiadomo, na co patrzy, sama wizytówka. */
function InnaOsoba({ osoba, przejdz, podazam, przelaczPodazanie }: InnaOsobaProps) {
  if (!osoba.znanyWidok) return <Wizytowka osoba={osoba} />;
  const przejscie = `Przejdź do widoku: ${osoba.nick}`;
  const podazanie = `Podążaj za: ${osoba.nick}`;
  return (
    <>
      <button className="do-osoby" aria-label={przejscie} title={przejscie} onClick={przejdz}>
        <Wizytowka osoba={osoba} />
        <img src="/do-widoku.svg" alt="" />
      </button>
      <PrzyciskNarzedzia
        nazwa={podazanie}
        title={podazanie}
        ikona={podazam ? "/oko-pelne.svg" : "/oko.svg"}
        wybrany={podazam}
        onClick={przelaczPodazanie}
      />
    </>
  );
}

/** Kolor i nick jednej osoby. */
function Wizytowka({ osoba: { nick, kolor }, ja = false }: { osoba: Osoba; ja?: boolean }) {
  return (
    <>
      <span className="kolor-osoby" data-testid="kolor-osoby" aria-hidden="true" style={{ backgroundColor: kolorOsoby(kolor) }} />
      {ja ? <MojNick nick={nick} /> : <span className="nick">{nick}</span>}
    </>
  );
}
