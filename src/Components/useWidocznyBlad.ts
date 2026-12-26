/** Przewija do błędu, który się pojawił, żeby nie został poza oknem. Zwrócony ref dostaje element z błędem. */
import { useEffect, useRef } from "react";

export function useWidocznyBlad<T extends Element>(blad: string | null | undefined) {
  const element = useRef<T>(null);
  useEffect(() => {
    if (blad) element.current!.scrollIntoView({ block: "nearest" });
  }, [blad]);
  return element;
}
