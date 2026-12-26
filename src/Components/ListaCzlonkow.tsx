/** Osoby na tablicy w oknie „Zaproś”. Usunięcie wymaga potwierdzenia w tym samym wierszu. */
import { type ReactNode, useRef, useState } from "react";
import type { Czlonek } from "../polaczenie/zaproszenia";
import { MojNick } from "./MojNick";
import { NAZWY_ROL } from "./opisy";

interface ListaCzlonkowProps {
  czlonkowie: Czlonek[];
  usun: (id: number) => Promise<boolean>;
}

export function ListaCzlonkow({ czlonkowie, usun }: ListaCzlonkowProps) {
  const naglowek = useRef<HTMLHeadingElement>(null);

  const usunIPrzeniesFokus = async (id: number) => {
    if (await usun(id)) naglowek.current?.focus(); // wiersz z fokusem właśnie zniknął
  };

  return (
    <section>
      <h3 ref={naglowek} tabIndex={-1}>Osoby na tablicy ({czlonkowie.length})</h3>
      <ul>
        {czlonkowie.map((osoba) =>
          // To okno widzi tylko właściciel, więc on jest też osobą, która patrzy.
          osoba.rola === "wlasciciel"
            ? <li key={osoba.id}><Opis glowny={<MojNick nick={osoba.nick} />} dodatkowy={NAZWY_ROL[osoba.rola]} /></li>
            : <WierszCzlonka key={osoba.id} osoba={osoba} usun={() => usunIPrzeniesFokus(osoba.id)} />,
        )}
      </ul>
    </section>
  );
}

function Opis({ glowny, dodatkowy }: { glowny: ReactNode; dodatkowy: string }) {
  return (
    <div className="opis">
      <strong>{glowny}</strong>
      <span>{dodatkowy}</span>
    </div>
  );
}

function WierszCzlonka({ osoba, usun }: { osoba: Czlonek; usun: () => Promise<void> }) {
  const [etap, setEtap] = useState<"spokoj" | "pytanie" | "usuwanie">("spokoj");

  const potwierdzono = async () => {
    setEtap("usuwanie");
    await usun();
    setEtap("pytanie"); // widać to tylko wtedy, gdy się nie udało
  };

  if (etap === "spokoj") {
    return (
      <li>
        <Opis glowny={osoba.nick} dodatkowy={NAZWY_ROL[osoba.rola]} />
        <button className="przycisk" aria-label={`Usuń: ${osoba.nick}`} onClick={() => setEtap("pytanie")}>Usuń</button>
      </li>
    );
  }
  const trwa = etap === "usuwanie";
  return (
    <li className="pytanie">
      <Opis glowny="Usunąć tę osobę?" dodatkowy={osoba.nick} />
      <button
        key="anuluj" // bez klucza React przerobiłby na ten przycisk poprzedni „Usuń” i autoFocus by nie zadziałał
        className="przycisk"
        aria-label={`Anuluj: ${osoba.nick}`}
        autoFocus
        disabled={trwa}
        onClick={() => setEtap("spokoj")}
      >
        Anuluj
      </button>
      <button className="przycisk niebezpieczny" aria-label={`Usuń: ${osoba.nick}`} disabled={trwa} onClick={potwierdzono}>
        Usuń
      </button>
    </li>
  );
}
