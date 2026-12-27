/** Ramka z jednym zdaniem dla użytkownika. Czytnik ekranu odczytuje je, gdy tylko się pojawi. */
import type { ReactNode, Ref } from "react";

interface KomunikatProps {
  rodzaj: "blad" | "informacja";
  children: ReactNode;
  /** Dodaje przycisk, który chowa komunikat. */
  zamknij?: () => void;
  ref?: Ref<HTMLParagraphElement>;
}

/** Żeby błąd nie był pokazany tylko kolorem. Czytnik ekranu go pomija. */
export function ZnakOstrzezenia() {
  return <span aria-hidden="true">⚠</span>;
}

export function Komunikat({ rodzaj, children, zamknij, ref }: KomunikatProps) {
  const blad = rodzaj === "blad";
  return (
    <p ref={ref} className={`komunikat ${rodzaj}`} role={blad ? "alert" : "status"}>
      {blad && <ZnakOstrzezenia />}
      <span>{children}</span>
      {zamknij && <button className="zamknij" aria-label="Zamknij komunikat" onClick={zamknij}>×</button>}
    </p>
  );
}
