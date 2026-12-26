/** Wejście na tablicę z adresu: pyta serwer o jej nazwę, po zgodzie pokazuje rysowanie, a po końcu rozmowy komunikat. */
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { KoniecRozmowy } from "../polaczenie/rozmowa";
import { pobierzTablice, type OpisTablicy } from "../polaczenie/tablice";
import { usePobrane } from "../polaczenie/usePobrane";
import { kodOdmowy } from "../polaczenie/zapytanie";
import { NieZnaleziono } from "./NieZnaleziono";
import { Okienko } from "./Okienko";
import { useNazwaTablicy } from "./useNazwaTablicy";
import { Whiteboard } from "./Whiteboard";

export function Tablica() {
  const { id = "" } = useParams();
  const { pobrane, sprobujPonownie } = usePobrane(useCallback(() => pobierzTablice(id), [id]));

  if (pobrane.etap === "ladowanie") return <main className="srodek">Wczytywanie tablicy…</main>;
  if (pobrane.etap === "gotowe") return <OtwartaTablica key={id} id={id} opis={pobrane.dane} />;
  if (!nieMaTablicy(pobrane.blad)) return <NieudaneOtwarcie sprobujPonownie={sprobujPonownie} />;
  return (
    <NieZnaleziono naglowek="Nie ma takiej tablicy">
      Mogła zostać usunięta albo nie masz do niej dostępu. Żeby dołączyć, poproś właściciela o zaproszenie.
    </NieZnaleziono>
  );
}

function OtwartaTablica({ id, opis }: { id: string; opis: OpisTablicy }) {
  const [koniec, setKoniec] = useState<KoniecRozmowy | null>(null);
  const { nazwa, poNazwie, zapiszNazwe } = useNazwaTablicy(id, opis.nazwa);
  if (koniec) return <ZamknietaTablica {...koniec} />;
  return (
    <>
      <TytulKarty nazwa={nazwa} />
      <Whiteboard id={id} {...opis} nazwa={nazwa} poKoncu={setKoniec} poNazwie={poNazwie} zapiszNazwe={zapiszNazwe} />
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

const POWODY_ZAMKNIECIA: Record<KoniecRozmowy["powod"], { naglowek: string; tresc: string }> = {
  tablica: {
    naglowek: "Nie masz już dostępu do tej tablicy",
    tresc: "Właściciel mógł usunąć Cię z tablicy. Żeby wrócić, poproś o nowe zaproszenie.",
  },
  osoba: {
    naglowek: "W tej przeglądarce zalogowano inne konto",
    tresc: "Żeby dalej rysować, otwórz tablicę jeszcze raz.",
  },
};

/** Pojawia się bez działania osoby, więc czytnik ekranu odczytuje go od razu. */
function ZamknietaTablica({ powod, przepadly }: KoniecRozmowy) {
  const { naglowek, tresc } = POWODY_ZAMKNIECIA[powod];
  return (
    <NieZnaleziono naglowek={naglowek}>
      <span role="alert">
        {tresc}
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
