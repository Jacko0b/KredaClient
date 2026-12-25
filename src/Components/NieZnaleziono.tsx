/** Ekran „tego tu nie ma” z przejściem do listy tablic: dla nieznanego adresu i niedostępnej tablicy. */
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Okienko } from "./Okienko";

interface NieZnalezionoProps {
  naglowek: string;
  children: ReactNode;
}

export function NieZnaleziono({ naglowek, children }: NieZnalezionoProps) {
  return (
    <Okienko naglowek={naglowek}>
      <p>{children}</p>
      <Link className="przycisk glowny" to="/">Moje tablice</Link>
    </Okienko>
  );
}
