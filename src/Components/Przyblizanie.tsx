/** Panel w prawym dolnym rogu tablicy: przyciski przybliżania i bieżący procent. */
import { nastepnyProg } from "../tablica/widok";

type Props = {
  procent: number;
  /** 1 przybliża, -1 oddala. */
  przybliz: (kierunek: 1 | -1) => void;
};

export function Przyblizanie({ procent, przybliz }: Props) {
  const przycisk = (kierunek: 1 | -1, nazwa: string, ikona: string) => (
    <button
      type="button"
      aria-label={nazwa}
      disabled={nastepnyProg(procent, kierunek) === undefined}
      onClick={() => przybliz(kierunek)}
    >
      <img src={ikona} alt="" />
    </button>
  );

  return (
    <div className="panel przyblizanie" role="group" aria-label="Przybliżenie">
      {przycisk(-1, "Pomniejsz", "/dash.svg")}
      <span aria-live="polite">{procent}%</span>
      {przycisk(1, "Powiększ", "/plus-lg.svg")}
    </div>
  );
}
