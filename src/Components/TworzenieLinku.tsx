/** Górna część okna „Zaproś”: wybór liczby osób i ramka z gotowym linkiem do skopiowania. */
import { useEffect, useRef, useState } from "react";
import type { NowyLink } from "../polaczenie/zaproszenia";
import { useKopiowanie } from "./useKopiowanie";
import { ZdaniaKopiowania } from "./ZdaniaKopiowania";

const NAJWIECEJ_OSOB = 10;

interface TworzenieLinkuProps {
  nowyLink: NowyLink | null;
  utworz: (osoby: number) => Promise<unknown>;
}

export function TworzenieLinku({ nowyLink, utworz }: TworzenieLinkuProps) {
  const poleOsoby = useRef<HTMLSelectElement>(null);
  const [trwa, setTrwa] = useState(false);

  // Nie autoFocus, bo React wykonuje go, zanim okno się otworzy.
  useEffect(() => poleOsoby.current!.focus(), []);

  const wyslij = async () => {
    setTrwa(true);
    await utworz(Number(poleOsoby.current!.value));
    setTrwa(false);
  };

  return (
    <section>
      <label htmlFor="zapros-osoby">Ile osób może wejść</label>
      <div className="nowy-link">
        <select id="zapros-osoby" ref={poleOsoby}>
          {Array.from({ length: NAJWIECEJ_OSOB }, (_, i) => <option key={i}>{i + 1}</option>)}
        </select>
        <button className={`przycisk ${nowyLink ? "" : "glowny"}`} disabled={trwa} onClick={wyslij}>
          {trwa ? "Tworzenie…" : "Utwórz link"}
        </button>
      </div>
      <p className="podpowiedz">Link działa 24 godziny.</p>
      {nowyLink && <GotowyLink key={nowyLink.idZaproszenia} link={nowyLink.link} />}
    </section>
  );
}

function GotowyLink({ link }: { link: string }) {
  const przycisk = useRef<HTMLButtonElement>(null);
  const kopiowanie = useKopiowanie(link, "Kopiuj zaproszenie");

  useEffect(() => przycisk.current!.focus(), []);

  return (
    <div className="gotowy-link">
      <input ref={kopiowanie.pole} readOnly value={link} aria-label="Link z zaproszeniem" />
      <button ref={przycisk} className="przycisk glowny" onClick={kopiowanie.skopiuj}>{kopiowanie.napis}</button>
      <ZdaniaKopiowania
        kopiowanie={kopiowanie}
        potwierdzenie="Skopiowano link z zaproszeniem"
        podpowiedz="Skopiuj link teraz. Później nie da się go pokazać."
      />
    </div>
  );
}
