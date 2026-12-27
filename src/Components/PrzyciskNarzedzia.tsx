/** Kwadratowy przycisk z ikoną, wspólny dla paska narzędzi, cofania, panelu przybliżania i podążania za osobą. */
import type { Ref } from "react";

type Props = {
  ref?: Ref<HTMLButtonElement>;
  nazwa: string;
  /** Dymek pod myszą, gdy sama ikona nie wystarcza. */
  title?: string;
  ikona: string;
  /** Dłuższe objaśnienie dla czytnika ekranu. */
  opis?: string;
  /** Tło CSS paska pod ikoną. Tylko dla oka: nie zmienia nazwy przycisku. */
  kolor?: string;
  onClick: () => void;
  /** Tylko dla przełączników, takich jak narzędzia. */
  wybrany?: boolean | "mixed";
  /** Nie ma i nie będzie czego nacisnąć, bo działania jeszcze nie napisano: klawisz Tab pomija przycisk. */
  disabled?: boolean;
  /** Chwilowo nie ma nic do zrobienia: przycisk zostaje w kolejności Tab i zachowuje fokus. */
  niedostepny?: boolean;
  /** Tylko dla przycisku, który otwiera panel: czy panel jest otwarty. */
  rozwiniety?: boolean;
  /** Skróty klawiszowe w zapisie `aria-keyshortcuts`. */
  skroty?: string;
};

export function PrzyciskNarzedzia({ nazwa, title, opis, ikona, kolor, onClick, wybrany, disabled, niedostepny, rozwiniety, skroty, ref }: Props) {
  return (
    <button
      ref={ref}
      type="button"
      className="przycisk-narzedzia"
      aria-label={nazwa}
      title={title}
      aria-description={opis}
      aria-pressed={wybrany}
      aria-expanded={rozwiniety}
      aria-keyshortcuts={skroty}
      disabled={disabled}
      aria-disabled={niedostepny}
      onClick={niedostepny ? undefined : onClick}
    >
      <img src={ikona} alt="" />
      {kolor && <span style={{ background: kolor }} />}
    </button>
  );
}
