/** Wiersz członka tablicy, którego właściciel może usunąć. Usunięcie wymaga potwierdzenia w tym samym wierszu. */
import { type ReactNode, useState } from "react";

interface WierszCzlonkaProps {
  nick: string;
  /** Zwraca, czy się udało. Po sukcesie wiersz czeka zablokowany, aż zniknie z listy. */
  usun: () => Promise<boolean>;
  poAnulowaniu?: () => void;
  /** Wiersz przed pytaniem. Jego przycisk woła `zapytaj`. */
  children: (zapytaj: () => void) => ReactNode;
}

export function WierszCzlonka({ nick, usun, poAnulowaniu, children }: WierszCzlonkaProps) {
  const [etap, setEtap] = useState<"spokoj" | "pytanie" | "usuwanie">("spokoj");

  const potwierdzono = async () => {
    setEtap("usuwanie");
    if (!(await usun())) setEtap("pytanie");
  };
  const anulowano = () => {
    setEtap("spokoj");
    poAnulowaniu?.();
  };

  if (etap === "spokoj") return <li>{children(() => setEtap("pytanie"))}</li>;
  const trwa = etap === "usuwanie";
  return (
    <li className="pytanie" ref={pokazWCalosci}>
      <Opis glowny="Usunąć tę osobę?" dodatkowy={nick} />
      <button
        key="anuluj" // bez klucza React mógłby przerobić na ten przycisk poprzedni i autoFocus by nie zadziałał
        className="przycisk"
        aria-label={`Anuluj: ${nick}`}
        autoFocus
        disabled={trwa}
        onClick={anulowano}
      >
        Anuluj
      </button>
      <button className="przycisk niebezpieczny" aria-label={`Usuń: ${nick}`} disabled={trwa} onClick={potwierdzono}>
        Usuń
      </button>
    </li>
  );
}

export function Opis({ glowny, dodatkowy }: { glowny: ReactNode; dodatkowy: string }) {
  return (
    <div className="opis">
      <strong>{glowny}</strong>
      <span>{dodatkowy}</span>
    </div>
  );
}

/** Pytanie jest wyższe od wiersza, więc w przewijanej liście mogłoby wystawać. */
function pokazWCalosci(wiersz: HTMLLIElement | null) {
  wiersz?.scrollIntoView({ block: "nearest" });
}
