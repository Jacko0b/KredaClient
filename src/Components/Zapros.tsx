/** Przycisk zapraszania i jego okno. Okno istnieje tylko wtedy, gdy jest otwarte, więc za każdym razem pobiera świeże dane. */
import { useState } from "react";
import { OknoZaproszen } from "./OknoZaproszen";

interface ZaprosProps {
  tablica: string;
  className: string;
  children: string;
}

export function Zapros({ tablica, className, children }: ZaprosProps) {
  const [otwarte, setOtwarte] = useState(false);
  return (
    <>
      <button className={className} onClick={() => setOtwarte(true)}>{children}</button>
      {otwarte && <OknoZaproszen tablica={tablica} poZamknieciu={() => setOtwarte(false)} />}
    </>
  );
}
