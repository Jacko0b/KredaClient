/** Osoby na tablicy w oknie „Zaproś”, także nieobecne. */
import { useRef } from "react";
import type { Czlonek } from "../polaczenie/zaproszenia";
import { MojNick } from "./MojNick";
import { NAZWY_ROL } from "./opisy";
import { Opis, WierszCzlonka } from "./WierszCzlonka";

interface ListaCzlonkowProps {
  czlonkowie: Czlonek[];
  usun: (id: number) => Promise<boolean>;
}

export function ListaCzlonkow({ czlonkowie, usun }: ListaCzlonkowProps) {
  const naglowek = useRef<HTMLHeadingElement>(null);

  const usunIPrzeniesFokus = async (id: number) => {
    const udalo = await usun(id);
    if (udalo) naglowek.current?.focus(); // wiersz z fokusem właśnie zniknął
    return udalo;
  };

  return (
    <section>
      <h3 ref={naglowek} tabIndex={-1}>Osoby na tablicy ({czlonkowie.length})</h3>
      <ul>
        {czlonkowie.map((osoba) =>
          // To okno widzi tylko właściciel, więc on jest też osobą, która patrzy.
          osoba.rola === "wlasciciel"
            ? <li key={osoba.id}><Opis glowny={<MojNick nick={osoba.nick} />} dodatkowy={NAZWY_ROL[osoba.rola]} /></li>
            : (
              <WierszCzlonka key={osoba.id} nick={osoba.nick} usun={() => usunIPrzeniesFokus(osoba.id)}>
                {(zapytaj) => (
                  <>
                    <Opis glowny={osoba.nick} dodatkowy={NAZWY_ROL[osoba.rola]} />
                    <button className="przycisk" aria-label={`Usuń: ${osoba.nick}`} onClick={zapytaj}>Usuń</button>
                  </>
                )}
              </WierszCzlonka>
            ),
        )}
      </ul>
    </section>
  );
}
