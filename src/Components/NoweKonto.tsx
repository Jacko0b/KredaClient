/** Formularz osoby bez konta, która otworzyła zaproszenie. Co jest nie tak z nickiem lub hasłem, mówi serwer. */
import { type FormEvent, useRef, useState } from "react";
import { zalozKonto } from "../polaczenie/sesja";
import { kodOdmowy, Odmowa, opisAwarii } from "../polaczenie/zapytanie";
import { Komunikat } from "./Komunikat";
import { Okienko } from "./Okienko";
import { Pole } from "./Pole";
import type { WejscieZZaproszenia } from "./Zaproszenie";

interface NoweKontoProps extends WejscieZZaproszenia {
  mamKonto: () => void;
}

export function NoweKonto({ klucz, naTablice, nieDziala, mamKonto }: NoweKontoProps) {
  const [blad, setBlad] = useState<string | null>(null);
  const [trwa, setTrwa] = useState(false);
  const [widacHaslo, setWidacHaslo] = useState(false);
  const poleNick = useRef<HTMLInputElement>(null);
  const poleHaslo = useRef<HTMLInputElement>(null);

  const wyslij = async (zdarzenie: FormEvent) => {
    zdarzenie.preventDefault();
    setBlad(null);
    setTrwa(true);
    try {
      naTablice(await zalozKonto(poleNick.current!.value.trim(), poleHaslo.current!.value, klucz));
    } catch (przyczyna) {
      if (kodOdmowy(przyczyna) === 404) return nieDziala();
      setTrwa(false);
      if (przyczyna instanceof Odmowa && przyczyna.odpowiedz.status === 422) {
        const { pole, powod } = await przyczyna.odpowiedz.json();
        setBlad(powod);
        (pole === "nick" ? poleNick : poleHaslo).current!.focus();
      } else {
        setBlad(opisAwarii(przyczyna));
      }
    }
  };

  return (
    <Okienko logo naglowek="Zaproszenie na tablicę">
      <p>Załóż konto, aby dołączyć.</p>
      {blad && <Komunikat rodzaj="blad">{blad}</Komunikat>}
      <form onSubmit={wyslij}>
        <Pole
          etykieta="Nick"
          podpowiedz="Do 30 liter, cyfr, kropek, podkreśleń i myślników."
          ref={poleNick}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          readOnly={trwa}
        />
        <Pole
          etykieta="Hasło"
          podpowiedz="Co najmniej 10 znaków."
          ref={poleHaslo}
          type={widacHaslo ? "text" : "password"}
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          readOnly={trwa}
        />
        <button type="button" className="przycisk tekstowy" onClick={() => setWidacHaslo(!widacHaslo)}>
          {widacHaslo ? "Ukryj hasło" : "Pokaż hasło"}
        </button>
        <button className="przycisk glowny" disabled={trwa}>
          {trwa ? "Zakładanie konta…" : "Załóż konto i dołącz"}
        </button>
        <button type="button" className="przycisk" disabled={trwa} onClick={mamKonto}>Mam już konto</button>
      </form>
    </Okienko>
  );
}
