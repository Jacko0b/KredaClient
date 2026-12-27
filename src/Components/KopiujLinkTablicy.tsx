/** Przycisk w panelu „Osoby”, którym członek kopiuje adres tablicy. W odróżnieniu od zaproszenia nikogo nie wpuszcza. */
import { useId } from "react";
import { useKopiowanie } from "./useKopiowanie";
import { ZdaniaKopiowania } from "./ZdaniaKopiowania";

export function KopiujLinkTablicy({ tablica }: { tablica: string }) {
  // Złożony z identyfikatora, bo adres w pasku przeglądarki może mieć dopiski.
  const link = `${location.origin}/tablica/${tablica}`;
  const kopiowanie = useKopiowanie(link, "Kopiuj link");
  const idPodpowiedzi = useId();

  return (
    <div className="link-tablicy">
      <button
        className="przycisk"
        aria-label={kopiowanie.skopiowano ? undefined : "Kopiuj link do tablicy"}
        aria-describedby={idPodpowiedzi}
        onClick={kopiowanie.skopiuj}
      >
        {kopiowanie.napis}
      </button>
      {kopiowanie.odmowa && <input ref={kopiowanie.pole} readOnly value={link} aria-label="Link do tablicy" />}
      <ZdaniaKopiowania
        kopiowanie={kopiowanie}
        potwierdzenie="Skopiowano link do tablicy"
        podpowiedz="Działa tylko u członków tablicy. Nikogo nie zaprasza."
        idPodpowiedzi={idPodpowiedzi}
      />
    </div>
  );
}
