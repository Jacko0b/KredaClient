/** Wejście na tablicę z adresu: pyta serwer o jej nazwę, a dopiero po zgodzie pokazuje rysowanie. */
import { useCallback, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { pobierzTablice } from "../polaczenie/tablice";
import { usePobrane } from "../polaczenie/usePobrane";
import { kodOdmowy } from "../polaczenie/zapytanie";
import { NieZnaleziono } from "./NieZnaleziono";
import { Okienko } from "./Okienko";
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
  if (pobrane.etap === "gotowe") return <Whiteboard id={id} {...pobrane.dane} />;
  if (!nieMaTablicy(pobrane.blad)) return <NieudaneOtwarcie sprobujPonownie={sprobujPonownie} />;
  return (
    <NieZnaleziono naglowek="Nie ma takiej tablicy">
      Mogła zostać usunięta albo nie masz do niej dostępu.
    </NieZnaleziono>
  );
}

/** Błędny identyfikator (400) wygląda dla użytkownika tak samo jak tablica, której nie ma. */
function nieMaTablicy(blad: unknown): boolean {
  return [400, 404].includes(kodOdmowy(blad) ?? 0);
}

function NieudaneOtwarcie({ sprobujPonownie }: { sprobujPonownie: () => void }) {
  return (
    <Okienko naglowek="Nie udało się otworzyć tablicy">
      <button className="przycisk glowny" onClick={sprobujPonownie}>Spróbuj ponownie</button>
      <Link className="przycisk" to="/">Moje tablice</Link>
    </Okienko>
  );
}
