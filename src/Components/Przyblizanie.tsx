/** Panel w prawym dolnym rogu tablicy: przyciski przybliżania i bieżący procent. */
import { nastepnyProg } from "../tablica/widok";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";

type Props = {
  procent: number;
  /** 1 przybliża, -1 oddala. */
  przybliz: (kierunek: 1 | -1) => void;
};

export function Przyblizanie({ procent, przybliz }: Props) {
  const przycisk = (kierunek: 1 | -1, nazwa: string, ikona: string) => (
    <PrzyciskNarzedzia
      nazwa={nazwa}
      ikona={ikona}
      niedostepny={nastepnyProg(procent, kierunek) === undefined}
      onClick={() => przybliz(kierunek)}
    />
  );

  return (
    <div className="panel przyblizanie" role="group" aria-label="Przybliżenie">
      {przycisk(-1, "Oddal", "/dash.svg")}
      <span aria-live="polite">{procent}%</span>
      {przycisk(1, "Przybliż", "/plus-lg.svg")}
    </div>
  );
}
