/** Zdania pod linkiem do skopiowania: potwierdzenie dla czytnika ekranu i widoczna podpowiedź albo powód odmowy. */
import type { useKopiowanie } from "./useKopiowanie";

interface ZdaniaKopiowaniaProps {
  kopiowanie: ReturnType<typeof useKopiowanie>;
  potwierdzenie: string;
  podpowiedz: string;
  idPodpowiedzi?: string;
}

export function ZdaniaKopiowania({ kopiowanie, potwierdzenie, podpowiedz, idPodpowiedzi }: ZdaniaKopiowaniaProps) {
  const { zdanie, skopiowano, odmowa } = kopiowanie;
  // Akapity są w DOM zawsze, bo czytnik pomija obszar dodany razem z tekstem.
  return (
    <>
      <p className="tylko-dla-czytnika" aria-live="polite">{skopiowano && potwierdzenie}</p>
      <p ref={zdanie} id={idPodpowiedzi} className="podpowiedz" aria-live="polite">
        {odmowa ? "Nie udało się skopiować. Link jest zaznaczony, skopiuj go ręcznie." : podpowiedz}
      </p>
    </>
  );
}
