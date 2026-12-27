/** Oddaje fokus przyciskowi, gdy znika element, który miał go w środku. Inaczej klawisz Tab zaczynałby od początku strony. */
import { useLayoutEffect, useRef, type RefObject } from "react";

/** Zwrócony ref dostaje znikający element. */
export function useOddanieFokusu(powrotFokusu: RefObject<HTMLButtonElement | null>) {
  const elementRef = useRef<HTMLDivElement>(null);

  // `useLayoutEffect`, bo sprząta, gdy element jest jeszcze na stronie i widać, czy ma w sobie fokus.
  useLayoutEffect(() => {
    const element = elementRef.current!;
    const powrot = powrotFokusu.current!;
    return () => {
      if (element.contains(document.activeElement)) powrot.focus();
    };
  }, [powrotFokusu]);

  return elementRef;
}
