/** Przycisk „Zaproś” na tablicy. Okno istnieje tylko wtedy, gdy jest otwarte, więc za każdym razem pobiera świeże dane. */
import { useState } from "react";
import { OknoZaproszen } from "./OknoZaproszen";

export function Zapros({ tablica }: { tablica: string }) {
  const [otwarte, setOtwarte] = useState(false);
  return (
    <>
      <button className="przycisk glowny zapros" onClick={() => setOtwarte(true)}>Zaproś</button>
      {otwarte && <OknoZaproszen tablica={tablica} poZamknieciu={() => setOtwarte(false)} />}
    </>
  );
}
