/** Przyciski ↶ i ↷ obok nazwy tablicy. Robią to samo co skróty z src/tablica/skroty.ts. */
import { PrzyciskNarzedzia } from "./PrzyciskNarzedzia";

type Props = {
  moznaCofnac: boolean;
  moznaPonowic: boolean;
  cofnij: () => void;
  ponow: () => void;
};

export function CofnijPonow({ moznaCofnac, moznaPonowic, cofnij, ponow }: Props) {
  return (
    <div className="cofnij-ponow">
      <PrzyciskNarzedzia
        nazwa="Cofnij"
        ikona="/cofnij.svg"
        skroty="Control+Z Meta+Z"
        niedostepny={!moznaCofnac}
        onClick={cofnij}
      />
      <PrzyciskNarzedzia
        nazwa="Ponów"
        ikona="/ponow.svg"
        skroty="Control+Y Control+Shift+Z Meta+Shift+Z"
        niedostepny={!moznaPonowic}
        onClick={ponow}
      />
    </div>
  );
}
