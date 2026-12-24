/** Okno właściciela tablicy: nowy link, czynne zaproszenia i osoby. Po każdej zmianie pobiera listy z serwera. */
import { type MouseEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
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
import { TworzenieLinku } from "./TworzenieLinku";

interface OknoZaproszenProps {
  tablica: string;
  poZamknieciu: () => void;
}

export function OknoZaproszen({ tablica, poZamknieciu }: OknoZaproszenProps) {
  const okno = useRef<HTMLDialogElement>(null);
  const miejsceBledu = useRef<HTMLDivElement>(null);
  const { pobrane, sprobujPonownie, odswiez } = usePobrane(useCallback(() => pobierzDostep(tablica), [tablica]));
  const [nowyLink, setNowyLink] = useState<NowyLink | null>(null);
  const [blad, setBlad] = useState<string | null>(null);

  // Przed zwykłymi efektami, żeby TworzenieLinku mogło ustawić fokus w otwartym już oknie.
  useLayoutEffect(() => okno.current!.showModal(), []);
  useEffect(() => {
    if (blad) miejsceBledu.current!.scrollIntoView({ block: "nearest" });
  }, [blad]);

  // Tło należy do samego <dialog>. Naciśnięcie, a nie kliknięcie, bo zaznaczanie linku myszą może skończyć się na tle.
  const zamknijZTla = (zdarzenie: MouseEvent) => {
    if (zdarzenie.target !== okno.current) return;
    zdarzenie.preventDefault(); // inaczej naciśnięcie zabrałoby fokus przyciskowi „Zaproś”
    okno.current.close();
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
    <dialog
      ref={okno}
      className="panel okno-zaproszen"
      aria-labelledby="zapros-naglowek"
      onClose={poZamknieciu}
      onMouseDown={zamknijZTla}
    >
      <div className="tresc">
        <header>
          <h2 id="zapros-naglowek">Zaproś na tablicę</h2>
          <button className="przycisk zamknij" aria-label="Zamknij" onClick={() => okno.current!.close()}>×</button>
        </header>
        <div ref={miejsceBledu}>{blad && <Komunikat rodzaj="blad">{blad}</Komunikat>}</div>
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
    </dialog>
  );
}
