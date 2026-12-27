/**
 * Ekran otwarty z linku /zaproszenie#KLUCZ. Samo otwarcie nie wysyła klucza: robi to dopiero przycisk,
 * i wtedy okazuje się, czy zaproszenie działa.
 */
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useSesja } from "../polaczenie/sesja";
import { pobierzMojeTablice } from "../polaczenie/tablice";
import { usePobrane } from "../polaczenie/usePobrane";
import { dolacz } from "../polaczenie/zaproszenia";
import { kodOdmowy, opisAwarii } from "../polaczenie/zapytanie";
import { Komunikat } from "./Komunikat";
import { Logowanie } from "./Logowanie";
import { NoweKonto } from "./NoweKonto";
import { Okienko } from "./Okienko";

export function Zaproszenie() {
  const klucz = useLocation().hash.slice(1);
  const sesja = useSesja();
  const navigate = useNavigate();
  const [nieczynny, setNieczynny] = useState<string | null>(null); // klucz, bo w tej karcie można otworzyć kolejny link
  const [maKonto, setMaKonto] = useState(false);

  if (!klucz || klucz === nieczynny) return <NieczynneZaproszenie />;

  const wejscie = {
    klucz,
    // Bez replace klucz zostałby w historii, pod przyciskiem „Wstecz”.
    naTablice: (id: string) => navigate(`/tablica/${id}`, { replace: true }),
    nieDziala: () => setNieczynny(klucz),
  };
  if (sesja === "wygasla" || sesja === "wylogowana") return <Logowanie sesja={sesja} />;
  if (sesja === "brak") {
    if (maKonto) return <Logowanie sesja={sesja} nieMamKonta={() => setMaKonto(false)} />;
    return <NoweKonto {...wejscie} mamKonto={() => setMaKonto(true)} />;
  }
  return <Dolaczanie {...wejscie} />;
}

export interface WejscieZZaproszenia {
  klucz: string;
  naTablice: (id: string) => void;
  nieDziala: () => void;
}

/** Pyta serwer, kto jest zalogowany. Gdy nikt, zmienia się stan sesji i ten ekran ustępuje miejsca formularzowi. */
function Dolaczanie({ klucz, naTablice, nieDziala }: WejscieZZaproszenia) {
  const { pobrane, sprobujPonownie } = usePobrane(pobierzMojeTablice);
  const [trwa, setTrwa] = useState(false);
  const [blad, setBlad] = useState<string | null>(null);

  const wejdz = async () => {
    setBlad(null);
    setTrwa(true);
    try {
      naTablice(await dolacz(klucz));
    } catch (przyczyna) {
      if (kodOdmowy(przyczyna) === 404) return nieDziala();
      setBlad(opisAwarii(przyczyna));
      setTrwa(false);
    }
  };

  if (pobrane.etap === "ladowanie") return <main className="srodek">Wczytywanie…</main>;
  if (pobrane.etap === "blad") {
    return (
      <Okienko naglowek="Nie udało się otworzyć zaproszenia">
        <button className="przycisk glowny" onClick={sprobujPonownie}>Spróbuj ponownie</button>
      </Okienko>
    );
  }
  return (
    <Okienko naglowek="Zaproszenie na tablicę">
      {blad && <Komunikat rodzaj="blad">{blad}</Komunikat>}
      <p>Dołączysz jako <strong>{pobrane.dane.nick}</strong>.</p>
      <button className="przycisk glowny" disabled={trwa} onClick={wejdz}>
        {trwa ? "Dołączanie…" : "Dołącz do tablicy"}
      </button>
    </Okienko>
  );
}

function NieczynneZaproszenie() {
  return (
    <Okienko naglowek="To zaproszenie nie działa">
      <p>Mogło wygasnąć, zostać wykorzystane albo cofnięte. Poproś o nowy link.</p>
      <Link className="przycisk glowny" to="/">Przejdź do Kredy</Link>
    </Okienko>
  );
}
