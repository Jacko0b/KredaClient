/** Pole „Hasło” z przełącznikiem, który odsłania wpisane znaki. Wspólne dla logowania i zakładania konta. */
import { type ComponentProps, useState } from "react";
import { Pole } from "./Pole";

interface PoleHaslaProps extends Pick<ComponentProps<"input">, "ref" | "autoFocus" | "readOnly"> {
  autoComplete: "current-password" | "new-password";
  podpowiedz?: string;
  blad?: string;
}

export function PoleHasla(pole: PoleHaslaProps) {
  const [widac, setWidac] = useState(false);
  return (
    <div className="pole-hasla">
      {/* Odsłonięte pole jest zwykłym tekstowym, więc telefon nie może poprawiać w nim liter ani pisowni. */}
      <Pole
        etykieta="Hasło"
        type={widac ? "text" : "password"}
        autoCapitalize="none"
        spellCheck={false}
        {...pole}
      />
      <button type="button" className="przycisk tekstowy" onClick={() => setWidac(!widac)}>
        {widac ? "Ukryj hasło" : "Pokaż hasło"}
      </button>
    </div>
  );
}
