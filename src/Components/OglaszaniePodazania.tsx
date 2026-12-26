/** Mówi czytnikowi ekranu o początku i końcu podążania, także wtedy, gdy kończy się ono bez naciśnięcia przycisku. */
import { useState } from "react";

/** `nick` osoby, za którą podążam. Element jest w DOM zawsze, bo czytnik pomija obszar dodany razem z tekstem. */
export function OglaszaniePodazania({ nick }: { nick?: string }) {
  const [podazalem, setPodazalem] = useState(false);
  if (nick !== undefined && !podazalem) setPodazalem(true);

  const poKoncu = podazalem ? "Podążanie zakończone" : "";
  return <p className="tylko-dla-czytnika" aria-live="polite">{nick === undefined ? poKoncu : `Podążasz za: ${nick}`}</p>;
}
