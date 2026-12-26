/**
 * Prawa strona tablicy: zwijana lista obecnych osób, a pod nią stan połączenia i komunikaty o błędach, których
 * zwinięcie listy nie chowa. Z listy przechodzi się do widoku osoby, a właściciel też zaprasza i usuwa.
 */
import { useCallback, useRef, useState } from "react";
import type { Osoba, StanRozmowy } from "../polaczenie/rozmowa";
import { usunCzlonka } from "../polaczenie/zaproszenia";
import { kolorOsoby } from "../tablica/koloryOsob";
import { Komunikat } from "./Komunikat";
import { MojNick } from "./MojNick";
import { StanPolaczenia } from "./StanPolaczenia";
import { WierszCzlonka } from "./WierszCzlonka";
import { Zapros } from "./Zapros";

// Ten sam próg co $pasek-pionowy w arkuszach. W mniejszym oknie lista zasłaniałaby za dużo tablicy.
const OKNO_Z_ROZWINIETA_LISTA = "(min-width: 600px) and (min-height: 480px)";
const miesciRozwinietaListe = () => matchMedia(OKNO_Z_ROZWINIETA_LISTA).matches;

interface PanelOsobProps {
  tablica: string;
  wlasciciel: boolean;
  stan: StanRozmowy;
  /** Zwraca false, gdy przejście się nie odbyło. */
  przejdzDoOsoby: (konto: number) => boolean;
  polaczPonownie: () => void;
}

export function PanelOsob({ tablica, wlasciciel, stan, przejdzDoOsoby, polaczPonownie }: PanelOsobProps) {
  const { osoby, odrzucono } = stan;
  const [rozwiniety, setRozwiniety] = useState(miesciRozwinietaListe);
  const [bledyUsuwania, setBledyUsuwania] = useState(0); // liczba, bo pytania mogą być otwarte w kilku wierszach
  const naglowek = useRef<HTMLButtonElement>(null);
  const pokazBladUsuwania = useCallback(() => {
    setBledyUsuwania((ile) => ile + 1);
    return () => setBledyUsuwania((ile) => ile - 1);
  }, []);

  const przejdzIOdslon = (konto: number) => {
    if (!przejdzDoOsoby(konto) || miesciRozwinietaListe()) return;
    setRozwiniety(false);
    naglowek.current?.focus(); // przycisk z fokusem znika razem z listą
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
              const wizytowka = <InnaOsoba osoba={osoba} przejdz={() => przejdzIOdslon(osoba.konto)} />;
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
        </div>
      </div>
      <StanPolaczenia stan={stan} polaczPonownie={polaczPonownie} />
      {odrzucono && <Komunikat rodzaj="blad">Nie udało się zapisać ostatniej zmiany.</Komunikat>}
      {bledyUsuwania > 0 && <Komunikat rodzaj="blad">Nie udało się usunąć osoby. Spróbuj ponownie.</Komunikat>}
    </section>
  );
}

/** Przycisk do widoku osoby, a dopóki nie wiadomo, na co patrzy, sama wizytówka. */
function InnaOsoba({ osoba, przejdz }: { osoba: Osoba; przejdz: () => void }) {
  if (!osoba.znanyWidok) return <Wizytowka osoba={osoba} />;
  const nazwa = `Przejdź do widoku: ${osoba.nick}`;
  return (
    <button className="do-osoby" aria-label={nazwa} title={nazwa} onClick={przejdz}>
      <Wizytowka osoba={osoba} />
      <img src="/do-widoku.svg" alt="" />
    </button>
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
