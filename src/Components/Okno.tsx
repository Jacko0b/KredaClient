/** Modalne okno dialogowe: otwiera się, gdy się pojawia, a nazwę dla czytnika ekranu bierze ze swojego nagłówka. */
import { type ComponentPropsWithoutRef, type ReactNode, useId, useLayoutEffect, useRef } from "react";

interface OknoProps extends Omit<ComponentPropsWithoutRef<"dialog">, "children"> {
  /** Nagłówek okna dostaje `idNaglowka`, a `zamknij` zamyka okno, po czym woła się `onClose`. */
  children: (okno: { idNaglowka: string; zamknij: () => void }) => ReactNode;
}

export function Okno({ className = "", children, ...atrybuty }: OknoProps) {
  const okno = useRef<HTMLDialogElement>(null);
  const idNaglowka = useId();

  // Przed zwykłymi efektami, żeby zawartość mogła w nich ustawić fokus w otwartym już oknie.
  useLayoutEffect(() => okno.current!.showModal(), []);

  return (
    <dialog {...atrybuty} ref={okno} className={`panel ${className}`} aria-labelledby={idNaglowka}>
      {children({ idNaglowka, zamknij: () => okno.current!.close() })}
    </dialog>
  );
}
