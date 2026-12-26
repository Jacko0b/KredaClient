/** Karta o połączeniu z serwerem i wczytywaniu rysunku. Widać ją tylko, gdy jest o czym mówić. */
import type { EtapLacza } from "../polaczenie/lacze";
import type { StanRozmowy } from "../polaczenie/rozmowa";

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

interface StanPolaczeniaProps {
  stan: StanRozmowy;
  polaczPonownie: () => void;
}

export function StanPolaczenia({ stan: { etap, wczytuje }, polaczPonownie }: StanPolaczeniaProps) {
  const { nazwa, dopisek = wczytuje ? "Wczytuję rysunek…" : undefined } = OPISY[etap];
  const polaczono = etap === "polaczono";
  return (
    // Elementy są w DOM zawsze, bo czytnik ekranu pomija obszar dodany razem z tekstem.
    <div className={polaczono && !wczytuje ? "tylko-dla-czytnika" : `panel polaczenie ${etap}`}>
      <div className="tekst">
        <p className={polaczono ? "tylko-dla-czytnika" : `stan ${etap}`}>
          <span role="status">{nazwa}</span>
        </p>
        <div aria-live="polite">{dopisek && <p className="dopisek">{dopisek}</p>}</div>
      </div>
      {etap === "rozlaczono" && <button className="przycisk glowny" onClick={polaczPonownie}>Połącz ponownie</button>}
    </div>
  );
}
