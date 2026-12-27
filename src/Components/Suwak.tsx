/** Suwak do wyboru liczby z zakresu. Nie wie, co ta liczba znaczy. */

type Props = {
  etykieta: string;
  wartosc: number;
  min: number;
  max: number;
  krok: number;
  disabled?: boolean;
  zmien: (wartosc: number) => void;
};

export function Suwak({ etykieta, wartosc, min, max, krok, disabled, zmien }: Props) {
  return (
    <input
      type="range"
      className="suwak"
      aria-label={etykieta}
      value={wartosc}
      min={min}
      max={max}
      step={krok}
      disabled={disabled}
      onChange={(zdarzenie) => zmien(Number(zdarzenie.target.value))}
    />
  );
}
