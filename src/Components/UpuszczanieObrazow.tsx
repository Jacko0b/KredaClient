/** Przyjmuje pliki przeciągnięte nad stronę i pokazuje, że można je upuścić. Bez niego przeglądarka otworzyłaby plik zamiast tablicy. */
import { useEffect, useState } from "react";
import { otwarteOkno } from "../tablica/pole";

/** `dodajObrazy` musi być stała między odświeżeniami. */
export function UpuszczanieObrazow({ dodajObrazy }: { dodajObrazy: (pliki: File[]) => void }) {
  const [moznaUpuscic, setMoznaUpuscic] = useState(false);

  // Na oknie, bo plik może trafić także w panel albo okno dialogowe.
  useEffect(() => {
    const sluchanie = new AbortController();
    const { signal } = sluchanie;
    const nadStrona = (zdarzenie: DragEvent) => {
      if (!niesiePliki(zdarzenie)) return;
      zdarzenie.preventDefault();
      const mozna = !otwarteOkno();
      zdarzenie.dataTransfer!.dropEffect = mozna ? "copy" : "none";
      setMoznaUpuscic(mozna);
    };
    window.addEventListener("dragenter", nadStrona, { signal });
    window.addEventListener("dragover", nadStrona, { signal });
    window.addEventListener("dragleave", ({ relatedTarget }) => {
      // Tak wygląda wyjście z okna i Escape. Przy przejściu między elementami strony cel jest znany.
      if (relatedTarget === null) setMoznaUpuscic(false);
    }, { signal });
    window.addEventListener("drop", (zdarzenie) => {
      if (!niesiePliki(zdarzenie)) return;
      zdarzenie.preventDefault();
      setMoznaUpuscic(false);
      const pliki = [...zdarzenie.dataTransfer!.files];
      if (pliki.length > 0 && !otwarteOkno()) dodajObrazy(pliki);
    }, { signal });
    return () => sluchanie.abort();
  }, [dodajObrazy]);

  if (!moznaUpuscic) return null;
  return (
    <div className="upuszczanie">
      <p className="panel">Upuść, aby dodać obraz</p>
    </div>
  );
}

function niesiePliki({ dataTransfer }: DragEvent): boolean {
  return dataTransfer!.types.includes("Files");
}
