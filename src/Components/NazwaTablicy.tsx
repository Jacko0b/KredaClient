/**
 * Nazwa tablicy w nagłówku. Po kliknięciu zamienia się w pole: Enter i wyjście z pola zapisują, a Escape porzuca
 * wpisany tekst. Co jest nie tak z nazwą, mówi serwer.
 */
import { type FocusEvent, type FormEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { Odmowa, opisAwarii } from "../polaczenie/zapytanie";
import { ZnakOstrzezenia } from "./Komunikat";

interface Props {
  nazwa: string;
  zapisz: (nazwa: string) => Promise<void>;
  poRozpoczeciu: () => void;
}

export function NazwaTablicy({ nazwa, zapisz, poRozpoczeciu }: Props) {
  /** Nazwa z chwili otwarcia pola, a `null` poza edycją. */
  const [edytowana, setEdytowana] = useState<string | null>(null);
  const [wrocFokus, setWrocFokus] = useState(false);

  if (edytowana === null) {
    return (
      <h1>
        <button
          type="button"
          title="Zmień nazwę"
          autoFocus={wrocFokus}
          onClick={() => {
            setEdytowana(nazwa);
            poRozpoczeciu();
          }}
        >
          {nazwa}
        </button>
      </h1>
    );
  }
  return (
    <PoleNazwy
      poczatkowa={edytowana}
      zapisz={zapisz}
      zakoncz={(zFokusem) => {
        setWrocFokus(zFokusem);
        setEdytowana(null);
      }}
    />
  );
}

interface PoleNazwyProps {
  poczatkowa: string;
  zapisz: Props["zapisz"];
  /** `zFokusem` mówi, czy fokus ma wrócić na nazwę. */
  zakoncz: (zFokusem: boolean) => void;
}

function PoleNazwy({ poczatkowa, zapisz, zakoncz }: PoleNazwyProps) {
  const [tekst, setTekst] = useState(poczatkowa);
  const [blad, setBlad] = useState<string | null>(null);
  const [trwa, setTrwa] = useState(false);
  const pole = useRef<HTMLInputElement>(null);
  const idBledu = useId();

  useEffect(() => pole.current!.select(), []);

  const zakonczZapisem = async () => {
    if (trwa) return;
    // Porównanie z nazwą z otwarcia: nietknięte pole nie może cofnąć zmiany, którą ktoś zrobił w tym czasie.
    if (tekst.trim() === poczatkowa) return zakoncz(document.activeElement === pole.current);
    setBlad(null);
    setTrwa(true);
    try {
      await zapisz(tekst);
      zakoncz(document.activeElement === pole.current);
    } catch (przyczyna) {
      setTrwa(false);
      setBlad(await opisOdmowy(przyczyna));
    }
  };

  const wyslij = (zdarzenie: FormEvent) => {
    zdarzenie.preventDefault();
    void zakonczZapisem();
  };

  const poWyjsciu = ({ currentTarget, relatedTarget, target }: FocusEvent) => {
    // Przejście na przycisk błędu to nie wyjście. Po przełączeniu okna pole nadal ma fokus w dokumencie.
    if (currentTarget.contains(relatedTarget) || document.activeElement === target) return;
    void zakonczZapisem();
  };

  const poKlawiszu = ({ key }: KeyboardEvent) => {
    if (key === "Escape" && !trwa) zakoncz(true);
  };

  return (
    <form onSubmit={wyslij} onBlur={poWyjsciu} onKeyDown={poKlawiszu}>
      <input
        ref={pole}
        aria-label="Nazwa tablicy"
        aria-invalid={blad ? true : undefined}
        aria-describedby={blad ? idBledu : undefined}
        aria-busy={trwa}
        autoComplete="off"
        autoFocus
        enterKeyHint="done"
        readOnly={trwa}
        value={tekst}
        onChange={({ target }) => {
          setTekst(target.value);
          setBlad(null);
        }}
      />
      {blad && (
        // Naciśnięcie w panelu nie zabiera fokusu z pola, więc nie zapisuje po drodze.
        <div className="panel blad-nazwy" onMouseDown={(zdarzenie) => zdarzenie.preventDefault()}>
          <p id={idBledu} className="blad-pola" role="alert">
            <ZnakOstrzezenia />
            <span>{blad}</span>
          </p>
          <button type="button" className="przycisk" onClick={() => zakoncz(true)}>Przywróć poprzednią</button>
        </div>
      )}
    </form>
  );
}

async function opisOdmowy(przyczyna: unknown): Promise<string> {
  if (przyczyna instanceof Odmowa && przyczyna.odpowiedz.status === 422) {
    return (await przyczyna.odpowiedz.json()).powod;
  }
  return opisAwarii(przyczyna);
}
