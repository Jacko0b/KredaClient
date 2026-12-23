/** Wejście na tablicę z adresu: pyta serwer o jej nazwę, a dopiero po zgodzie pokazuje rysowanie. */
import { useCallback, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { pobierzTablice } from "../polaczenie/tablice";
import { usePobrane } from "../polaczenie/usePobrane";
import { Odmowa } from "../polaczenie/zapytanie";
import Whiteboard from "./Whiteboard";

export function Tablica() {
  const { id = "" } = useParams();
  const { pobrane, sprobujPonownie } = usePobrane(useCallback(() => pobierzTablice(id), [id]));
  const nazwa = pobrane.etap === "gotowe" ? pobrane.dane.nazwa : null;

  useEffect(() => {
    if (nazwa === null) return;
    const zwyklyTytul = document.title;
    document.title = `${nazwa} – Kreda`;
    return () => {
      document.title = zwyklyTytul;
    };
  }, [nazwa]);

  if (pobrane.etap === "ladowanie") return <main className="srodek">Wczytywanie tablicy…</main>;
  if (pobrane.etap === "gotowe") return <Whiteboard nazwa={pobrane.dane.nazwa} />;
  return nieMaTablicy(pobrane.blad) ? <BrakTablicy /> : <NieudaneOtwarcie sprobujPonownie={sprobujPonownie} />;
}

/** Błędny identyfikator (400) wygląda dla użytkownika tak samo jak tablica, której nie ma. */
function nieMaTablicy(blad: unknown): boolean {
  return blad instanceof Odmowa && [400, 404].includes(blad.odpowiedz.status);
}

function BrakTablicy() {
  return (
    <main className="srodek">
      <div className="panel okienko odmowa">
        <h1>Nie ma takiej tablicy</h1>
        <p>Mogła zostać usunięta albo nie masz do niej dostępu.</p>
        <Link className="przycisk glowny" to="/">Moje tablice</Link>
      </div>
    </main>
  );
}

function NieudaneOtwarcie({ sprobujPonownie }: { sprobujPonownie: () => void }) {
  return (
    <main className="srodek">
      <div className="panel okienko odmowa">
        <h1>Nie udało się otworzyć tablicy</h1>
        <button className="przycisk glowny" onClick={sprobujPonownie}>Spróbuj ponownie</button>
        <Link className="przycisk" to="/">Moje tablice</Link>
      </div>
    </main>
  );
}
