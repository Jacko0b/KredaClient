/** Okno o zmianach, które przepadły, gdy ich tablica nie była już otwarta. Pojawia się nad każdym ekranem po zalogowaniu. */
import { type Utrata, useUtrata, zapomnijUtrate } from "../polaczenie/niewyslane";
import { Okno } from "./Okno";

export function OknoUtraty() {
  const utrata = useUtrata();
  return utrata && <Wiadomosc {...utrata} />;
}

/** Naciśnięcie tła go nie zamyka, bo tej wiadomości nie da się przywołać ponownie. */
function Wiadomosc({ nick, powod }: Utrata) {
  return (
    <Okno role="alertdialog" aria-describedby="utrata-tresc" onClose={zapomnijUtrate}>
      {({ idNaglowka, zamknij }) => (
        <div className="okienko">
          <h2 id={idNaglowka}>Ostatnie zmiany nie zostały zapisane</h2>
          <p id="utrata-tresc">
            {powod === "osoba" && <>Należały do konta <strong>{nick}</strong>, a teraz zalogowane jest inne.</>}
            {powod === "tablica" && "Zalogowane konto nie ma dostępu do tablicy, na której powstały."}
            {powod === "serwer" && "Serwer ich nie przyjął."}
            {" Nie da się ich odzyskać."}
          </p>
          <button className="przycisk glowny" onClick={zamknij}>Rozumiem</button>
        </div>
      )}
    </Okno>
  );
}
