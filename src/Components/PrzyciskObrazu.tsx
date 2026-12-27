/** Przycisk „Obraz” w pasku narzędzi: otwiera systemowy wybór plików i oddaje wybrane. */
import { useRef, type RefObject } from "react";
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";

export interface DodawanieZPaska {
  /** Dostaje co najmniej jeden plik. */
  dodajObrazy: (pliki: File[]) => void;
  /** Przycisk, na który wraca fokus z karty wysyłania i z komunikatu. */
  obrazRef: RefObject<HTMLButtonElement | null>;
}

export function PrzyciskObrazu({ dodajObrazy, obrazRef }: DodawanieZPaska) {
  const poleRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <PrzyciskNarzedzia ref={obrazRef} nazwa="Obraz" ikona="/image.svg" onClick={() => poleRef.current!.click()} />
      <input
        ref={poleRef}
        type="file"
        hidden
        multiple
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={({ target }) => {
          const wybrane = [...target.files!];
          target.value = ""; // bez tego ponowny wybór tego samego pliku niczego nie zgłasza
          if (wybrane.length > 0) dodajObrazy(wybrane);
        }}
      />
    </>
  );
}
