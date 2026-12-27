/** Karta z postępem dodawania obrazów i przyciskiem, który je przerywa. Czytnik ekranu słyszy tylko początek i koniec. */
import type { RefObject } from "react";
import type { Postep, StanDodawania } from "../obrazy/dodawanie";
import { useOddanieFokusu } from "./useOddanieFokusu";

interface KartaWysylaniaProps {
  stan: StanDodawania;
  anuluj: () => void;
  /** Przycisk, który dostaje fokus, gdy karta znika, mając fokus w środku. */
  powrotFokusu: RefObject<HTMLButtonElement | null>;
}

export function KartaWysylania({ stan: { postep, dodano }, anuluj, powrotFokusu }: KartaWysylaniaProps) {
  const poKoncu = dodano ? "Dodano obraz" : "";
  return (
    <>
      {/* Jest w DOM zawsze, bo czytnik pomija obszar dodany razem z tekstem. */}
      <p className="tylko-dla-czytnika" aria-live="polite">{postep ? "Wysyłam obraz" : poKoncu}</p>
      {postep && <Karta postep={postep} anuluj={anuluj} powrotFokusu={powrotFokusu} />}
    </>
  );
}

type KartaProps = Omit<KartaWysylaniaProps, "stan"> & { postep: Postep };

function Karta({ postep, anuluj, powrotFokusu }: KartaProps) {
  const kartaRef = useOddanieFokusu(powrotFokusu);
  return (
    <div ref={kartaRef} className="panel wysylanie">
      <div className="tresc">
        <span>{opis(postep)}</span>
        <progress aria-label="Wysyłanie obrazu" max={100} value={postep.procent} />
      </div>
      <button className="przycisk" onClick={anuluj}>Anuluj</button>
    </div>
  );
}

function opis({ etap, procent, numer, ile }: Postep): string {
  if (etap === "przygotowanie") return "Przygotowuję…";
  if (etap === "zapisywanie") return "Zapisuję…";
  return ile > 1 ? `Wysyłam ${numer} z ${ile}` : `Wysyłam… ${procent}%`;
}
