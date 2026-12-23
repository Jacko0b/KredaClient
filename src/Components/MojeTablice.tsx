/** Ekran startowy zalogowanej osoby: lista jej tablic, tworzenie nowej i wylogowanie. */
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { wyloguj } from "../polaczenie/sesja";
import { pobierzMojeTablice, type Rola, utworzTablice, type WpisListy } from "../polaczenie/tablice";
import { usePobrane } from "../polaczenie/usePobrane";
import { Komunikat } from "./Komunikat";

const NAZWY_ROL: Record<Rola, string> = { wlasciciel: "Właściciel", czlonek: "Członek" };
const DZIEN = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", year: "numeric" });
const GODZINA = new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit" });

export function MojeTablice() {
  const { pobrane, sprobujPonownie } = usePobrane(pobierzMojeTablice);
  const [wToku, setWToku] = useState<"tworzenie" | "wylogowanie" | null>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const navigate = useNavigate();

  const wykonaj = async (czynnosc: "tworzenie" | "wylogowanie", zrob: () => Promise<void>, opisBledu: string) => {
    setBlad(null);
    setWToku(czynnosc);
    try {
      await zrob();
    } catch {
      setBlad(opisBledu);
      setWToku(null);
    }
  };
  const nowaTablica = () =>
    wykonaj(
      "tworzenie",
      async () => navigate(`/tablica/${await utworzTablice()}`),
      "Nie udało się utworzyć tablicy. Spróbuj ponownie.",
    );
  const zakonczSesje = () => wykonaj("wylogowanie", wyloguj, "Nie udało się wylogować. Spróbuj ponownie.");

  return (
    <div className="moje-tablice">
      <header>
        <img src="/logo_1.svg" alt="" />
        <span className="kreda">Kreda</span>
        <span className="nick">{pobrane.etap === "gotowe" && pobrane.dane.nick}</span>
        <button className="przycisk" disabled={wToku !== null} onClick={zakonczSesje}>
          Wyloguj
        </button>
      </header>
      <main>
        <div className="naglowek">
          <h1>Moje tablice</h1>
          <button
            className="przycisk glowny"
            disabled={wToku !== null || pobrane.etap === "ladowanie"}
            onClick={nowaTablica}
          >
            {wToku === "tworzenie" ? "Tworzenie…" : "+ Nowa tablica"}
          </button>
        </div>
        {blad && <Komunikat rodzaj="blad">{blad}</Komunikat>}
        {pobrane.etap === "ladowanie" && <p className="panel pusty">Wczytywanie tablic…</p>}
        {pobrane.etap === "gotowe" && <Lista tablice={pobrane.dane.tablice} />}
        {pobrane.etap === "blad" && (
          <>
            <Komunikat rodzaj="blad">Nie udało się wczytać tablic.</Komunikat>
            <button className="przycisk" onClick={sprobujPonownie}>Spróbuj ponownie</button>
          </>
        )}
      </main>
    </div>
  );
}

function Lista({ tablice }: { tablice: WpisListy[] }) {
  if (tablice.length === 0) {
    return (
      <div className="panel pusty">
        <p><strong>Nie masz jeszcze żadnej tablicy</strong></p>
        <p>Utwórz pierwszą przyciskiem „Nowa tablica”.</p>
      </div>
    );
  }
  return (
    <ul className="panel">
      {tablice.map((tablica) => (
        <li key={tablica.id}>
          <Wiersz tablica={tablica} />
        </li>
      ))}
    </ul>
  );
}

function Wiersz({ tablica }: { tablica: WpisListy }) {
  const utworzono = new Date(tablica.utworzono);
  return (
    <Link to={`/tablica/${tablica.id}`}>
      <span className="opis">
        <span className="nazwa">{tablica.nazwa}</span>
        <time dateTime={tablica.utworzono}>{`${DZIEN.format(utworzono)}, ${GODZINA.format(utworzono)}`}</time>
      </span>
      <span>{NAZWY_ROL[tablica.rola]}</span>
      <span aria-hidden="true">›</span>
    </Link>
  );
}
