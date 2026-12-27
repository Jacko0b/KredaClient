/**
 * Panel zaznaczenia: przyciski robią z zaznaczonymi elementami to, co skróty, a same linie i strzałki mają też wybór grotów.
 * Istnieje tylko, gdy coś jest zaznaczone.
 */
import { useLayoutEffect, useRef, type KeyboardEvent, type RefObject } from "react";
import type { DzialanieNaZaznaczeniu } from "../tablica/dzialaniaNaZaznaczeniu";
import type { WspolneGroty } from "../tablica/groty";
import type { Groty } from "../tablica/rodzaje/strzalka";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";
import { NARZEDZIA } from "./wygladKresek";

const GROTY: { groty: Groty; nazwa: string; ikona: string }[] = [
  { groty: "brak", nazwa: "Bez grotu", ikona: NARZEDZIA.linia.ikona },
  { groty: "koniec", nazwa: "Grot na końcu", ikona: NARZEDZIA.strzalka.ikona },
  { groty: "poczatek", nazwa: "Grot na początku", ikona: NARZEDZIA.strzalkaWstecz.ikona },
  { groty: "oba", nazwa: "Groty na obu końcach", ikona: NARZEDZIA.strzalkaObustronna.ikona },
];

/** Co panel wie o zaznaczeniu i co może z nim zrobić. */
export type StanZaznaczenia = {
  naZaznaczeniu: (dzialanie: DzialanieNaZaznaczeniu) => void;
  groty: WspolneGroty;
  zmienGroty: (groty: Groty) => void;
};

type Props = StanZaznaczenia & {
  /** Przycisk, który dostaje fokus, gdy panel znika, mając fokus w środku. */
  powrotFokusu: RefObject<HTMLButtonElement | null>;
};

export function PanelZaznaczenia({ naZaznaczeniu, groty, zmienGroty, powrotFokusu }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);

  // `useLayoutEffect`, bo sprząta, gdy panel jest jeszcze na stronie i widać, czy ma w sobie fokus.
  useLayoutEffect(() => {
    const panel = panelRef.current!;
    const powrot = powrotFokusu.current!;
    return () => {
      if (panel.contains(document.activeElement)) powrot.focus();
    };
  }, [powrotFokusu]);

  // Przytrzymany Enter naciskałby przycisk raz za razem, a skróty powielania i zmiany kolejności też się nie powtarzają.
  const zatrzymajPowtarzanie = (zdarzenie: KeyboardEvent) => {
    if (zdarzenie.repeat && zdarzenie.key === "Enter") zdarzenie.preventDefault();
  };

  return (
    <div
      ref={panelRef}
      className="panel panel-przy-pasku panel-zaznaczenia"
      role="group"
      aria-label="Zaznaczenie"
      onKeyDown={zatrzymajPowtarzanie}
    >
      <div className="rzad">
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
      {groty && (
        <div className="rzad" role="group" aria-label="Groty">
          {GROTY.map((wybor) => (
            <PrzyciskNarzedzia
              key={wybor.groty}
              nazwa={wybor.nazwa}
              title={wybor.nazwa}
              ikona={wybor.ikona}
              wybrany={wybor.groty === groty}
              onClick={() => zmienGroty(wybor.groty)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
