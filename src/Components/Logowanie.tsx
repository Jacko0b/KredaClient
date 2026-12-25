/** Ekran logowania. Nie ma własnego adresu: zastępuje ekran, który wymaga sesji, i znika po zalogowaniu. */
import { type FormEvent, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { type Sesja, zaloguj } from "../polaczenie/sesja";
import { Odmowa, opisAwarii } from "../polaczenie/zapytanie";
import { Komunikat } from "./Komunikat";
import { Okienko } from "./Okienko";
import { Pole } from "./Pole";
import { PoleHasla } from "./PoleHasla";

function powodLogowania(sesja: Sesja, sciezka: string): string | null {
  if (sesja === "wygasla") return "Sesja wygasła. Zaloguj się ponownie.";
  return sciezka === "/" ? null : "Zaloguj się, aby otworzyć tablicę.";
}

function opisBledu(blad: unknown): string {
  if (!(blad instanceof Odmowa)) return opisAwarii(blad);
  const { status, headers } = blad.odpowiedz;
  if (status === 401) return "Nieprawidłowy nick lub hasło.";
  if (status === 429) {
    const sekundy = headers.get("Retry-After");
    return `Za dużo prób. Spróbuj ponownie ${sekundy ? `za ${sekundy} s` : "później"}.`;
  }
  return opisAwarii(blad);
}

interface LogowanieProps {
  sesja: Sesja;
  /** Powrót do zakładania konta. Podaje go tylko ekran, z którego da się je założyć. */
  nieMamKonta?: () => void;
}

export function Logowanie({ sesja, nieMamKonta }: LogowanieProps) {
  const { pathname } = useLocation();
  const [blad, setBlad] = useState<string | null>(null);
  const [trwa, setTrwa] = useState(false);
  const poleNick = useRef<HTMLInputElement>(null);
  const poleHaslo = useRef<HTMLInputElement>(null);
  const powod = powodLogowania(sesja, pathname);

  const wyslij = async (zdarzenie: FormEvent) => {
    zdarzenie.preventDefault();
    const nick = poleNick.current!;
    const haslo = poleHaslo.current!;
    const puste = [nick, haslo].find((pole) => !pole.value.trim());
    if (puste) {
      setBlad("Wpisz nick i hasło.");
      puste.focus();
      return;
    }

    setBlad(null);
    setTrwa(true);
    try {
      await zaloguj(nick.value.trim(), haslo.value);
    } catch (przyczyna) {
      setBlad(opisBledu(przyczyna));
      setTrwa(false);
      if (przyczyna instanceof Odmowa && przyczyna.odpowiedz.status === 401) {
        haslo.value = "";
        haslo.focus();
      }
    }
  };

  return (
    <Okienko logo naglowek="Kreda">
      {blad && <Komunikat rodzaj="blad">{blad}</Komunikat>}
      {!blad && !trwa && powod && <Komunikat rodzaj="informacja">{powod}</Komunikat>}
      <form onSubmit={wyslij}>
        <Pole
          etykieta="Nick"
          ref={poleNick}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          readOnly={trwa}
        />
        <PoleHasla ref={poleHaslo} autoComplete="current-password" readOnly={trwa} />
        <button className="przycisk glowny" disabled={trwa}>
          {trwa ? "Logowanie…" : "Zaloguj się"}
        </button>
        {nieMamKonta && (
          <button type="button" className="przycisk" disabled={trwa} onClick={nieMamKonta}>
            Nie mam konta
          </button>
        )}
      </form>
    </Okienko>
  );
}
