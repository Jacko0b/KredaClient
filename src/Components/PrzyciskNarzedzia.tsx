/** Kwadratowy przycisk z samą ikoną, wspólny dla paska narzędzi i panelu przybliżania. */
type Props = {
  nazwa: string;
  ikona: string;
  onClick: () => void;
  /** Tylko dla przełączników, takich jak narzędzia. */
  wybrany?: boolean;
  disabled?: boolean;
};

export function PrzyciskNarzedzia({ nazwa, ikona, onClick, wybrany, disabled }: Props) {
  return (
    <button
      type="button"
      className="przycisk-narzedzia"
      aria-label={nazwa}
      aria-pressed={wybrany}
      disabled={disabled}
      onClick={onClick}
    >
      <img src={ikona} alt="" />
    </button>
  );
}
