/** Ramka z jednym zdaniem dla użytkownika. Czytnik ekranu odczytuje je, gdy tylko się pojawi. */
import type { ReactNode } from "react";

interface KomunikatProps {
  rodzaj: "blad" | "informacja";
  children: ReactNode;
}

export function Komunikat({ rodzaj, children }: KomunikatProps) {
  const blad = rodzaj === "blad";
  return (
    <p className={`komunikat ${rodzaj}`} role={blad ? "alert" : "status"}>
      {blad && <span aria-hidden="true">⚠</span>}
      <span>{children}</span>
    </p>
  );
}
