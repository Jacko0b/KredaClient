/** Wiersz członka tablicy, którego właściciel może usunąć. Usunięcie wymaga potwierdzenia w tym samym wierszu. */
import { type ReactNode, useEffect, useState } from "react";

interface WierszCzlonkaProps {
  nick: string;
  /** Zwraca, czy się udało. Po sukcesie wiersz czeka zablokowany, aż zniknie z listy. */
  usun: () => Promise<boolean>;
  /** Pokazuje błąd poza wierszem i zwraca funkcję, która go chowa. Musi być stała między renderami. */
  pokazBlad?: () => () => void;
  /** Wiersz przed pytaniem. Jego przycisk woła `zapytaj`. */
  children: (zapytaj: () => void) => ReactNode;
}

export function WierszCzlonka({ nick, usun, pokazBlad, children }: WierszCzlonkaProps) {
  const [etap, setEtap] = useState<"spokoj" | "pytanie" | "usuwanie" | "blad">("spokoj");

  // Błąd znika przy następnej próbie, po „Anuluj” i razem z wierszem, na przykład gdy zerwie się połączenie.
  useEffect(() => (etap === "blad" ? pokazBlad?.() : undefined), [etap, pokazBlad]);

  const potwierdzono = async () => {
    setEtap("usuwanie");
    if (!(await usun())) setEtap("blad");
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
        onClick={() => setEtap("spokoj")}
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
