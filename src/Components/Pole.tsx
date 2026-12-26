/** Pole formularza z etykietą i opcjonalną podpowiedzią albo błędem. Czytnik ekranu odczytuje je razem z polem. */
import { type ComponentProps, useId } from "react";
import { ZnakOstrzezenia } from "./Komunikat";
import { useWidocznyBlad } from "./useWidocznyBlad";

interface PoleProps extends ComponentProps<"input"> {
  etykieta: string;
  podpowiedz?: string;
  blad?: string; // zastępuje podpowiedź
}

export function Pole({ etykieta, podpowiedz, blad, ...pole }: PoleProps) {
  const id = useId();
  const idOpisu = `${id}-opis`;
  const calePole = useWidocznyBlad<HTMLDivElement>(blad);
  return (
    <div className="pole" ref={calePole}>
      <label htmlFor={id}>{etykieta}</label>
      <input
        id={id}
        aria-invalid={blad ? true : undefined}
        aria-describedby={blad || podpowiedz ? idOpisu : undefined}
        {...pole}
      />
      {blad ? (
        <p id={idOpisu} className="blad-pola" role="alert">
          <ZnakOstrzezenia />
          <span>{blad}</span>
        </p>
      ) : (
        podpowiedz && <p id={idOpisu} className="podpowiedz">{podpowiedz}</p>
      )}
    </div>
  );
}
