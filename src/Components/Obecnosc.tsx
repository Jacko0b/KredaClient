/** Panel „Obecność” na tablicy: stan połączenia z serwerem, wczytywanie rysunku i lista osób, które są teraz na tablicy. */
import type { EtapLacza } from "../polaczenie/lacze";
import type { StanRozmowy } from "../polaczenie/rozmowa";
import { Komunikat } from "./Komunikat";
import { MojNick } from "./MojNick";

const OPISY: Record<EtapLacza, { nazwa: string; dopisek?: string }> = {
  laczenie: { nazwa: "Łączę…" },
  polaczono: { nazwa: "Połączono" },
  ponawianie: {
    nazwa: "Łączę ponownie…",
    dopisek: "Rysuj dalej i nie zamykaj karty. Zmiany wyślą się po połączeniu.",
  },
  rozlaczono: {
    nazwa: "Rozłączono",
    dopisek: "Połącz ponownie, zanim zamkniesz kartę lub wyjdziesz z tablicy, bo niewysłane zmiany przepadną.",
  },
};

interface ObecnoscProps {
  stan: StanRozmowy;
  polaczPonownie: () => void;
}

export function Obecnosc({ stan: { etap, osoby, odrzucono, wczytuje }, polaczPonownie }: ObecnoscProps) {
  const { nazwa, dopisek = wczytuje ? "Wczytuję rysunek…" : undefined } = OPISY[etap];
  return (
    <section className="panel obecnosc" aria-label="Obecność">
      <p className={`stan ${etap}`}>
        <span role="status">{nazwa}</span>
        {/* Poza role="status", żeby czytnik ekranu nie mówił przy każdym wejściu i wyjściu. */}
        {osoby.length > 0 && <span>&nbsp;· osoby: {osoby.length}</span>}
      </p>
      {/* Zawsze w panelu, bo czytnik ekranu pomija obszar dodany razem z tekstem. */}
      <div aria-live="polite">{dopisek && <p className="dopisek">{dopisek}</p>}</div>
      {etap === "rozlaczono" && <button className="przycisk glowny" onClick={polaczPonownie}>Połącz ponownie</button>}
      {odrzucono && <Komunikat rodzaj="blad">Nie udało się zapisać ostatniej zmiany.</Komunikat>}
      {osoby.length > 0 && (
        <ul>
          {osoby.map((nick, i) => <li key={nick}>{i === 0 ? <MojNick nick={nick} /> : nick}</li>)}
        </ul>
      )}
    </section>
  );
}
