/** Formularz osoby bez konta, która otworzyła zaproszenie. Co jest nie tak z nickiem lub hasłem, mówi serwer. */
import { type FormEvent, useRef, useState } from "react";
import { zalozKonto } from "../polaczenie/sesja";
import { kodOdmowy, Odmowa, opisAwarii } from "../polaczenie/zapytanie";
import { Komunikat } from "./Komunikat";
import { Okienko } from "./Okienko";
import { Pole } from "./Pole";
import { PoleHasla } from "./PoleHasla";
import { useWidocznyBlad } from "./useWidocznyBlad";
import type { WejscieZZaproszenia } from "./Zaproszenie";

interface NoweKontoProps extends WejscieZZaproszenia {
  mamKonto: () => void;
}

export function NoweKonto({ klucz, naTablice, nieDziala, mamKonto }: NoweKontoProps) {
  // Z `pole` to odmowa nicku lub hasła, bez niego awaria, która nie dotyczy żadnego pola.
  const [blad, setBlad] = useState<{ pole?: "nick" | "haslo"; powod: string } | null>(null);
  const [trwa, setTrwa] = useState(false);
  const poleNick = useRef<HTMLInputElement>(null);
  const poleHaslo = useRef<HTMLInputElement>(null);
  const awaria = blad && !blad.pole ? blad.powod : null;
  const komunikatAwarii = useWidocznyBlad<HTMLParagraphElement>(awaria);
  const bladPola = (pole: "nick" | "haslo") => (blad?.pole === pole ? blad.powod : undefined);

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
        setBlad({ pole, powod });
        (pole === "nick" ? poleNick : poleHaslo).current!.focus();
      } else {
        setBlad({ powod: opisAwarii(przyczyna) });
      }
    }
  };

  return (
    <Okienko logo naglowek="Zaproszenie na tablicę">
      <p>Załóż konto, aby dołączyć.</p>
      {awaria && <Komunikat ref={komunikatAwarii} rodzaj="blad">{awaria}</Komunikat>}
      <form onSubmit={wyslij}>
        <Pole
          etykieta="Nick"
          podpowiedz="Do 30 liter, cyfr, kropek, podkreśleń i myślników."
          blad={bladPola("nick")}
          ref={poleNick}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          readOnly={trwa}
        />
        <PoleHasla
          podpowiedz="Co najmniej 10 znaków."
          blad={bladPola("haslo")}
          ref={poleHaslo}
          autoComplete="new-password"
          readOnly={trwa}
        />
        <button className="przycisk glowny" disabled={trwa}>
          {trwa ? "Zakładanie konta…" : "Załóż konto i dołącz"}
        </button>
        <button type="button" className="przycisk" disabled={trwa} onClick={mamKonto}>Mam już konto</button>
      </form>
    </Okienko>
  );
}
