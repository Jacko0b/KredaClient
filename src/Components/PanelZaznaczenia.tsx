/** Panel zaznaczenia: przyciski robią z zaznaczonymi elementami to, co skróty. Istnieje tylko, gdy coś jest zaznaczone. */
import type { KeyboardEvent, RefObject } from "react";
import type { DzialanieNaZaznaczeniu } from "../tablica/dzialaniaNaZaznaczeniu";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";
import { useOddanieFokusu } from "./useOddanieFokusu";

export type NaZaznaczeniu = (dzialanie: DzialanieNaZaznaczeniu) => void;

type Props = {
  naZaznaczeniu: NaZaznaczeniu;
  /** Przycisk, który dostaje fokus, gdy panel znika, mając fokus w środku. */
  powrotFokusu: RefObject<HTMLButtonElement | null>;
};

export function PanelZaznaczenia({ naZaznaczeniu, powrotFokusu }: Props) {
  const panelRef = useOddanieFokusu(powrotFokusu);

  // Przytrzymany Enter naciskałby przycisk raz za razem, a skróty powielania i zmiany kolejności też się nie powtarzają.
  const zatrzymajPowtarzanie = (zdarzenie: KeyboardEvent) => {
    if (zdarzenie.repeat && zdarzenie.key === "Enter") zdarzenie.preventDefault();
  };

  return (
    <div
      ref={panelRef}
      className="panel panel-przy-pasku"
      role="group"
      aria-label="Zaznaczenie"
      onKeyDown={zatrzymajPowtarzanie}
    >
      <PrzyciskNarzedzia
        nazwa="Powiel"
        title="Powiel (Ctrl+D)"
        skroty="Control+D Meta+D"
        ikona="/powiel.svg"
        onClick={() => naZaznaczeniu("powiel")}
      />
      <PrzyciskNarzedzia
        nazwa="Na wierzch"
        title="Na wierzch (Ctrl+])"
        skroty="Control+] Meta+]"
        ikona="/na-wierzch.svg"
        onClick={() => naZaznaczeniu("naWierzch")}
      />
      <PrzyciskNarzedzia
        nazwa="Pod spód"
        title="Pod spód (Ctrl+[)"
        skroty="Control+[ Meta+["
        ikona="/pod-spod.svg"
        onClick={() => naZaznaczeniu("podSpod")}
      />
      {/* Żeby palec celujący w „Pod spód” nie usuwał. */}
      <span className="rozdzielnik" aria-hidden="true" />
      <PrzyciskNarzedzia
        nazwa="Usuń"
        title="Usuń (Delete)"
        skroty="Delete Backspace"
        ikona="/usun.svg"
        onClick={() => naZaznaczeniu("usunZaznaczone")}
      />
    </div>
  );
}
