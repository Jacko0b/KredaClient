/** Okno o zmianach, które przepadły, gdy ich tablica nie była już otwarta. Pojawia się nad każdym ekranem po zalogowaniu. */
import { useLayoutEffect, useRef } from "react";
import { type Utrata, useUtrata, zapomnijUtrate } from "../polaczenie/niewyslane";

export function OknoUtraty() {
  const utrata = useUtrata();
  return utrata && <Okno {...utrata} />;
}

/** Naciśnięcie tła go nie zamyka, bo tej wiadomości nie da się przywołać ponownie. */
function Okno({ nick, powod }: Utrata) {
  const okno = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => okno.current!.showModal(), []);

  return (
    <dialog
      ref={okno}
      className="panel"
      role="alertdialog"
      aria-labelledby="utrata-naglowek"
      aria-describedby="utrata-tresc"
      onClose={zapomnijUtrate}
    >
      <div className="okienko">
        <h2 id="utrata-naglowek">Ostatnie zmiany nie zostały zapisane</h2>
        <p id="utrata-tresc">
          {powod === "osoba" && <>Należały do konta <strong>{nick}</strong>, a teraz zalogowane jest inne.</>}
          {powod === "tablica" && "Zalogowane konto nie ma dostępu do tablicy, na której powstały."}
          {powod === "serwer" && "Serwer ich nie przyjął."}
          {" Nie da się ich odzyskać."}
        </p>
        <button className="przycisk glowny" onClick={() => okno.current!.close()}>Rozumiem</button>
      </div>
    </dialog>
  );
}
