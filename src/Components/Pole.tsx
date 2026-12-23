/** Pole formularza z etykietą i opcjonalną podpowiedzią, którą czytnik ekranu odczytuje razem z polem. */
import { type ComponentProps, useId } from "react";

interface PoleProps extends ComponentProps<"input"> {
  etykieta: string;
  podpowiedz?: string;
}

export function Pole({ etykieta, podpowiedz, ...pole }: PoleProps) {
  const id = useId();
  const idPodpowiedzi = `${id}-podpowiedz`;
  return (
    <div className="pole">
      <label htmlFor={id}>{etykieta}</label>
      <input id={id} aria-describedby={podpowiedz && idPodpowiedzi} {...pole} />
      {podpowiedz && <p id={idPodpowiedzi} className="podpowiedz">{podpowiedz}</p>}
    </div>
  );
}
