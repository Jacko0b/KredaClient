/** Okno właściciela tablicy: nowy link, czynne zaproszenia i osoby. Po każdej zmianie pobiera listy z serwera. */
import { type MouseEvent, useCallback, useState } from "react";
import { usePobrane } from "../polaczenie/usePobrane";
import {
  cofnijZaproszenie,
  type NowyLink,
  pobierzDostep,
  usunCzlonka,
  utworzLink,
} from "../polaczenie/zaproszenia";
import { Komunikat } from "./Komunikat";
import { ListaCzlonkow } from "./ListaCzlonkow";
import { ListaZaproszen } from "./ListaZaproszen";
import { Okno } from "./Okno";
import { TworzenieLinku } from "./TworzenieLinku";
import { useWidocznyBlad } from "./useWidocznyBlad";

interface OknoZaproszenProps {
  tablica: string;
  poZamknieciu: () => void;
}

export function OknoZaproszen({ tablica, poZamknieciu }: OknoZaproszenProps) {
  const { pobrane, sprobujPonownie, odswiez } = usePobrane(useCallback(() => pobierzDostep(tablica), [tablica]));
  const [nowyLink, setNowyLink] = useState<NowyLink | null>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const komunikatBledu = useWidocznyBlad<HTMLParagraphElement>(blad);

  // Tło należy do samego <dialog>. Naciśnięcie, a nie kliknięcie, bo zaznaczanie linku myszą może skończyć się na tle.
  const zamknijZTla = (zdarzenie: MouseEvent<HTMLDialogElement>) => {
    if (zdarzenie.target !== zdarzenie.currentTarget) return;
    zdarzenie.preventDefault(); // inaczej naciśnięcie zabrałoby fokus przyciskowi „Zaproś”
    zdarzenie.currentTarget.close();
  };

  /** Zwraca, czy się udało. */
  const zmien = async (zrob: () => Promise<void>, czego: string): Promise<boolean> => {
    setBlad(null);
    try {
      await zrob();
    } catch {
      setBlad(`Nie udało się ${czego}. Spróbuj ponownie.`);
      return false;
    }
    await odswiez();
    return true;
  };
  const utworz = (osoby: number) =>
    zmien(async () => setNowyLink(await utworzLink(tablica, osoby)), "utworzyć linku");
  const cofnij = (id: number) =>
    zmien(async () => {
      await cofnijZaproszenie(tablica, id);
      setNowyLink((link) => (link?.idZaproszenia === id ? null : link));
    }, "cofnąć zaproszenia");
  const usun = (id: number) => zmien(() => usunCzlonka(tablica, id), "usunąć osoby");

  return (
    <Okno className="okno-zaproszen" onClose={poZamknieciu} onMouseDown={zamknijZTla}>
      {({ idNaglowka, zamknij }) => (
        <div className="tresc">
          <header>
            <h2 id={idNaglowka}>Zaproś na tablicę</h2>
            <button className="przycisk zamknij" aria-label="Zamknij" onClick={zamknij}>×</button>
          </header>
          <div className="przewijane">
            {blad && <Komunikat ref={komunikatBledu} rodzaj="blad">{blad}</Komunikat>}
            <TworzenieLinku nowyLink={nowyLink} utworz={utworz} />
            {pobrane.etap === "ladowanie" && <p className="stan-list">Wczytywanie…</p>}
            {pobrane.etap === "blad" && (
              <div className="stan-list">
                <Komunikat rodzaj="blad">Nie udało się wczytać zaproszeń i osób.</Komunikat>
                <button className="przycisk" onClick={sprobujPonownie}>Spróbuj ponownie</button>
              </div>
            )}
            {pobrane.etap === "gotowe" && (
              <>
                <ListaZaproszen zaproszenia={pobrane.dane.zaproszenia} cofnij={cofnij} />
                <ListaCzlonkow czlonkowie={pobrane.dane.czlonkowie} usun={usun} />
              </>
            )}
          </div>
        </div>
      )}
    </Okno>
  );
}
