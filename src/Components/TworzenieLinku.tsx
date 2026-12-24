/** Górna część okna „Zaproś”: wybór liczby osób i ramka z gotowym linkiem do skopiowania. */
import { useEffect, useRef, useState } from "react";
import type { NowyLink } from "../polaczenie/zaproszenia";

const NAJWIECEJ_OSOB = 10;
const CZAS_POTWIERDZENIA = 2000; // ms

interface TworzenieLinkuProps {
  nowyLink: NowyLink | null;
  utworz: (osoby: number) => Promise<unknown>;
}

export function TworzenieLinku({ nowyLink, utworz }: TworzenieLinkuProps) {
  const poleOsoby = useRef<HTMLSelectElement>(null);
  const [trwa, setTrwa] = useState(false);

  // Nie autoFocus, bo React wykonuje go, zanim okno się otworzy.
  useEffect(() => poleOsoby.current!.focus(), []);

  const wyslij = async () => {
    setTrwa(true);
    await utworz(Number(poleOsoby.current!.value));
    setTrwa(false);
  };

  return (
    <section>
      <label htmlFor="zapros-osoby">Ile osób może wejść</label>
      <div className="nowy-link">
        <select id="zapros-osoby" ref={poleOsoby}>
          {Array.from({ length: NAJWIECEJ_OSOB }, (_, i) => <option key={i}>{i + 1}</option>)}
        </select>
        <button className={`przycisk ${nowyLink ? "" : "glowny"}`} disabled={trwa} onClick={wyslij}>
          {trwa ? "Tworzenie…" : "Utwórz link"}
        </button>
      </div>
      <p className="podpowiedz">Link działa 24 godziny.</p>
      {nowyLink && <GotowyLink key={nowyLink.idZaproszenia} link={nowyLink.link} />}
    </section>
  );
}

function GotowyLink({ link }: { link: string }) {
  const pole = useRef<HTMLInputElement>(null);
  const kopiuj = useRef<HTMLButtonElement>(null);
  const [wynik, setWynik] = useState<"skopiowano" | "odmowa" | null>(null);

  useEffect(() => kopiuj.current!.focus(), []);
  useEffect(() => {
    if (wynik !== "skopiowano") return;
    const zegar = setTimeout(() => setWynik(null), CZAS_POTWIERDZENIA);
    return () => clearTimeout(zegar);
  }, [wynik]);

  const skopiuj = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setWynik("skopiowano");
    } catch {
      pole.current!.select();
      setWynik("odmowa");
    }
  };

  return (
    <div className="gotowy-link">
      <input ref={pole} readOnly value={link} aria-label="Link z zaproszeniem" />
      <button ref={kopiuj} className="przycisk glowny" onClick={skopiuj}>
        {wynik === "skopiowano" ? "Skopiowano ✓" : "Kopiuj"}
      </button>
      <p className="tylko-dla-czytnika" role="status">{wynik === "skopiowano" && "Skopiowano link"}</p>
      <p className="podpowiedz" role="status">
        {wynik === "odmowa"
          ? "Nie udało się skopiować. Link jest zaznaczony, skopiuj go ręcznie."
          : "Skopiuj link teraz. Później nie da się go pokazać."}
      </p>
    </div>
  );
}
