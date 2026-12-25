/** Kwadratowy przycisk z samą ikoną, wspólny dla paska narzędzi, cofania i panelu przybliżania. */
import type { Ref } from "react";

type Props = {
  ref?: Ref<HTMLButtonElement>;
  nazwa: string;
  ikona: string;
  onClick: () => void;
  /** Tylko dla przełączników, takich jak narzędzia. */
  wybrany?: boolean;
  disabled?: boolean;
  /** Tylko dla przycisku, który otwiera panel: czy panel jest otwarty. */
  rozwiniety?: boolean;
  /** Skróty klawiszowe w zapisie `aria-keyshortcuts`. */
  skroty?: string;
};

export function PrzyciskNarzedzia({ nazwa, ikona, onClick, wybrany, disabled, rozwiniety, skroty, ref }: Props) {
  return (
    <button
      ref={ref}
      type="button"
      className="przycisk-narzedzia"
      aria-label={nazwa}
      aria-pressed={wybrany}
      aria-expanded={rozwiniety}
      aria-keyshortcuts={skroty}
      disabled={disabled}
      onClick={onClick}
    >
      <img src={ikona} alt="" />
    </button>
  );
}
