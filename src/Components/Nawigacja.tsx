/** Prawy dolny róg tablicy: „Wróć” po skoku do widoku osoby oraz przybliżanie z bieżącym procentem. */
import { useRef } from "react";
import { nastepnyProg } from "../tablica/widok";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";

type Props = {
  procent: number;
  /** 1 przybliża, -1 oddala. */
  przybliz: (kierunek: 1 | -1) => void;
  moznaWrocic: boolean;
  /** Zwraca false, gdy teraz nie da się wrócić. */
  wroc: () => boolean;
};

export function Nawigacja({ procent, przybliz, moznaWrocic, wroc }: Props) {
  const przyblizanie = useRef<HTMLDivElement>(null);
  const przycisk = (kierunek: 1 | -1, nazwa: string, ikona: string) => (
    <PrzyciskNarzedzia
      nazwa={nazwa}
      ikona={ikona}
      niedostepny={nastepnyProg(procent, kierunek) === undefined}
      onClick={() => przybliz(kierunek)}
    />
  );
  // „Wróć” zaraz zniknie. Fokus dostaje grupa, a nie przycisk, żeby przytrzymany Enter niczego nie nacisnął.
  const wrocIOddajFokus = () => {
    if (wroc()) przyblizanie.current!.focus();
  };

  return (
    <div className="nawigacja">
      {moznaWrocic && (
        <button className="przycisk wroc" title="Wróć do miejsca sprzed skoku" onClick={wrocIOddajFokus}>
          <img src="/do-widoku.svg" alt="" />
          Wróć
        </button>
      )}
      <div ref={przyblizanie} className="panel przyblizanie" role="group" aria-label="Przybliżenie" tabIndex={-1}>
        {przycisk(-1, "Oddal", "/dash.svg")}
        <span aria-live="polite">{procent}%</span>
        {przycisk(1, "Przybliż", "/plus-lg.svg")}
      </div>
    </div>
  );
}
