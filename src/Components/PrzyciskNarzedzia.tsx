/** Kwadratowy przycisk z samą ikoną, wspólny dla paska narzędzi i panelu przybliżania. */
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
};

export function PrzyciskNarzedzia({ nazwa, ikona, onClick, wybrany, disabled, rozwiniety, ref }: Props) {
  return (
    <button
      ref={ref}
      type="button"
      className="przycisk-narzedzia"
      aria-label={nazwa}
      aria-pressed={wybrany}
      aria-expanded={rozwiniety}
      disabled={disabled}
      onClick={onClick}
    >
      <img src={ikona} alt="" />
    </button>
  );
}
