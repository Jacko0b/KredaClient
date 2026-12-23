/** Czynne zaproszenia w oknie „Zaproś”, z cofaniem jednym kliknięciem. */
import { useState } from "react";
import type { Zaproszenie } from "../polaczenie/zaproszenia";
import { GODZINA } from "./opisy";

interface ListaZaproszenProps {
  zaproszenia: Zaproszenie[];
  cofnij: (id: number) => Promise<boolean>;
}

export function ListaZaproszen({ zaproszenia, cofnij }: ListaZaproszenProps) {
  return (
    <section>
      <h3>Czynne zaproszenia</h3>
      {zaproszenia.length === 0 && <p className="podpowiedz">Nie ma czynnych zaproszeń.</p>}
      <ul>
        {zaproszenia.map((zaproszenie) => (
          <Wiersz key={zaproszenie.id} zaproszenie={zaproszenie} cofnij={() => cofnij(zaproszenie.id)} />
        ))}
      </ul>
    </section>
  );
}

/** Zaproszenie działa dobę, więc wygasa dziś albo jutro. */
function opisTerminu(wygasa: Date): string {
  const dzien = wygasa.toDateString() === new Date().toDateString() ? "dziś" : "jutra";
  return `do ${dzien}, ${GODZINA.format(wygasa)}`;
}

function Wiersz({ zaproszenie, cofnij }: { zaproszenie: Zaproszenie; cofnij: () => Promise<boolean> }) {
  const [trwa, setTrwa] = useState(false);
  const termin = opisTerminu(new Date(zaproszenie.wygasa));

  const kliknieto = async () => {
    setTrwa(true);
    await cofnij();
    setTrwa(false);
  };

  return (
    <li>
      <div className="opis">
        <strong>Wolne miejsca: {zaproszenie.wolne} z {zaproszenie.miejsca}</strong>
        <time dateTime={zaproszenie.wygasa}>{termin}</time>
      </div>
      <button className="przycisk" aria-label={`Cofnij: ${termin}`} disabled={trwa} onClick={kliknieto}>
        Cofnij
      </button>
    </li>
  );
}
