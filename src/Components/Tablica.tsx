/** Wejście na tablicę z adresu: pyta serwer o jej nazwę, po zgodzie pokazuje rysowanie, a po utracie dostępu komunikat. */
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { pobierzTablice, type OpisTablicy } from "../polaczenie/tablice";
import { usePobrane } from "../polaczenie/usePobrane";
import { kodOdmowy } from "../polaczenie/zapytanie";
import { NieZnaleziono } from "./NieZnaleziono";
import { Okienko } from "./Okienko";
import Whiteboard from "./Whiteboard";

export function Tablica() {
  const { id = "" } = useParams();
  const { pobrane, sprobujPonownie } = usePobrane(useCallback(() => pobierzTablice(id), [id]));

  if (pobrane.etap === "ladowanie") return <main className="srodek">Wczytywanie tablicy…</main>;
  if (pobrane.etap === "gotowe") return <OtwartaTablica key={id} id={id} opis={pobrane.dane} />;
  if (!nieMaTablicy(pobrane.blad)) return <NieudaneOtwarcie sprobujPonownie={sprobujPonownie} />;
  return (
    <NieZnaleziono naglowek="Nie ma takiej tablicy">
      Mogła zostać usunięta albo nie masz do niej dostępu.
    </NieZnaleziono>
  );
}

function OtwartaTablica({ id, opis }: { id: string; opis: OpisTablicy }) {
  /** Czy razem z dostępem przepadły niezapisane zmiany. Dopóki jest dostęp, null. */
  const [przepadly, setPrzepadly] = useState<boolean | null>(null);
  if (przepadly !== null) return <UtraconyDostep przepadly={przepadly} />;
  return (
    <>
      <TytulKarty nazwa={opis.nazwa} />
      <Whiteboard id={id} {...opis} poUtracieDostepu={setPrzepadly} />
    </>
  );
}

function TytulKarty({ nazwa }: { nazwa: string }) {
  useEffect(() => {
    const zwyklyTytul = document.title;
    document.title = `${nazwa} – Kreda`;
    return () => {
      document.title = zwyklyTytul;
    };
  }, [nazwa]);
  return null;
}

/** Pojawia się bez działania osoby, więc czytnik ekranu odczytuje go od razu. */
function UtraconyDostep({ przepadly }: { przepadly: boolean }) {
  return (
    <NieZnaleziono naglowek="Nie masz już dostępu do tej tablicy">
      <span role="alert">
        Właściciel mógł usunąć Cię z tablicy. Żeby wrócić, poproś o nowe zaproszenie.
        {przepadly && " Ostatnie zmiany nie zostały zapisane."}
      </span>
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
