/**
 * Panel zaznaczenia: przyciski robią z zaznaczonymi elementami to, co skróty, a dla kształtów jest też ich obrys
 * i wypełnienie. Istnieje tylko, gdy coś jest zaznaczone.
 */
import { useLayoutEffect, useRef, type KeyboardEvent, type RefObject } from "react";
import type { DzialanieNaZaznaczeniu, ZmianaCzesci } from "../tablica/dzialaniaNaZaznaczeniu";
import type { Czesci } from "../tablica/rodzaje/ksztalt";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";
import type { Ustawienia } from "./ustawieniaRysowania";
import { WygladKsztaltu } from "./WygladKsztaltu";

type NaZaznaczeniu = (dzialanie: DzialanieNaZaznaczeniu) => void;

type Powrot = RefObject<HTMLButtonElement | null>;

export type Zaznaczone = {
  naZaznaczeniu: NaZaznaczeniu;
  /** Kolory zaznaczonych kształtów, od najniższego. Pusta lista, gdy żadnego nie ma. */
  ksztalty: Czesci[];
  zmienKsztalty: (zmiana: ZmianaCzesci) => void;
};

type Wyglad = Pick<Zaznaczone, "ksztalty" | "zmienKsztalty"> & {
  /** Ustawienia kształtów: z nich bierze się kolor włączanej części i w nich zostaje własny. */
  styl: Ustawienia;
  zmienStyl: (styl: Ustawienia) => void;
};

type Props = Wyglad & Zaznaczone & {
  /** Przycisk, który dostaje fokus, gdy panel albo jego część znika, mając fokus w środku. */
  powrotFokusu: Powrot;
};

export function PanelZaznaczenia({ naZaznaczeniu, powrotFokusu, ...wyglad }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  usePowrotFokusu(panelRef, powrotFokusu);
  const maKsztalty = wyglad.ksztalty.length > 0;

  // Przytrzymany Enter naciskałby przycisk raz za razem, a skróty powielania i zmiany kolejności też się nie powtarzają.
  const zatrzymajPowtarzanie = (zdarzenie: KeyboardEvent) => {
    if (zdarzenie.repeat && zdarzenie.key === "Enter") zdarzenie.preventDefault();
  };

  return (
    <div
      ref={panelRef}
      className={`panel panel-przy-pasku panel-zaznaczenia${maKsztalty ? " panel-z-wygladem" : ""}`}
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
      {maKsztalty && <WygladZaznaczonych {...wyglad} powrotFokusu={powrotFokusu} />}
    </div>
  );
}

/** Zmiana dotyczy zaznaczonych kształtów, a nie tego, który powstanie następny. */
function WygladZaznaczonych(props: Wyglad & { powrotFokusu: Powrot }) {
  const { ksztalty, zmienKsztalty, styl, zmienStyl, powrotFokusu } = props;
  const wygladRef = useRef<HTMLDivElement>(null);
  usePowrotFokusu(wygladRef, powrotFokusu);
  return (
    <WygladKsztaltu
      ref={wygladRef}
      ksztalty={ksztalty}
      styl={styl}
      poZatwierdzeniu
      zmien={(zmiana, wlasny) => {
        if (wlasny) zmienStyl({ ...styl, ...wlasny });
        zmienKsztalty(zmiana);
      }}
    />
  );
}

function usePowrotFokusu(czescRef: RefObject<HTMLElement | null>, powrotFokusu: Powrot) {
  // `useLayoutEffect`, bo sprząta, gdy część jest jeszcze na stronie i widać, czy ma w sobie fokus.
  useLayoutEffect(() => {
    const czesc = czescRef.current!;
    const powrot = powrotFokusu.current!;
    return () => {
      if (czesc.contains(document.activeElement)) powrot.focus();
    };
  }, [czescRef, powrotFokusu]);
}
