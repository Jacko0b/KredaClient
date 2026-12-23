/** Ekran tablicy: miejsce na płótno i paski narzędzi. Samo rysowanie jest w src/tablica. */
import { useRef, useEffect, useState } from "react";
import { useUser } from "../UserContext";
import { useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import type { NazwaNarzedzia } from "../tablica/narzedzia";
import { utworzPlotno, type Plotno } from "../tablica/plotno";
import type { Styl } from "../tablica/rodzaje/kreska";

// Grubość w dziesiątych częściach jednostki, krycie w procentach.
const KOLORY: { nazwa: string; styl: Styl }[] = [
  { nazwa: "Czarny", styl: { kolor: "#000000", grubosc: 30, krycie: 100 } },
  { nazwa: "Czerwony", styl: { kolor: "#ff0000", grubosc: 30, krycie: 100 } },
  { nazwa: "Zielony", styl: { kolor: "#00ff00", grubosc: 30, krycie: 100 } },
  { nazwa: "Niebieski", styl: { kolor: "#0000ff", grubosc: 30, krycie: 100 } },
  { nazwa: "Pomarańczowy", styl: { kolor: "#ffa500", grubosc: 30, krycie: 100 } },
  { nazwa: "Fioletowy półprzezroczysty", styl: { kolor: "#800080", grubosc: 60, krycie: 20 } },
];

function Whiteboard() {
  const kontenerRef = useRef<HTMLDivElement>(null);
  const plotnoRef = useRef<Plotno | null>(null);
  const [narzedzie, setNarzedzie] = useState<NazwaNarzedzia>("olowek");
  const [styl, setStyl] = useState(KOLORY[0].styl);
  const {username} = useUser();
  const {whiteboardId} = useParams();
  const navigate = useNavigate();

  useEffect(() =>{
    if(!username){
      navigate(`/?returnId=${whiteboardId}`);
    }
  },[])

  useEffect(() => {
    const plotno = utworzPlotno(kontenerRef.current!);
    plotnoRef.current = plotno;
    return () => plotno.usun();
  }, [whiteboardId]);

  useEffect(() => {
    plotnoRef.current?.wybierz(narzedzie, styl);
  }, [whiteboardId, narzedzie, styl]);

  return (
    <div id="Board">
      <Header />
      <div ref={kontenerRef} className={`plotno ${narzedzie}`} />
      <Footer
        wybrane={narzedzie}
        wybierzNarzedzie={setNarzedzie}
        wybranyStyl={styl}
        wybierzStyl={setStyl}
        />
    </div>
  );
}

type FooterProps = {
  wybrane: NazwaNarzedzia;
  wybierzNarzedzie: (narzedzie: NazwaNarzedzia) => void;
  wybranyStyl: Styl;
  wybierzStyl: (styl: Styl) => void;
};

function Header() {
  return (
    <div id="Header">
      <img src="/logo_1.svg" />
      <img src="/person-lines-fill.svg" />
    </div>
  );
}

// Przycisk bez narzędzia czeka na swoje zadanie i nie daje się wybrać.
const PRZYCISKI: { nazwa: string; ikona: string; narzedzie?: NazwaNarzedzia }[] = [
  { nazwa: "Zaznaczanie", ikona: "/cursor.svg" },
  { nazwa: "Łapka", ikona: "/Hand.svg" },
  { nazwa: "Ołówek", ikona: "/pencil.svg", narzedzie: "olowek" },
  { nazwa: "Gumka", ikona: "/Rubber.svg", narzedzie: "gumka" },
  { nazwa: "Obraz", ikona: "/image.svg" },
  { nazwa: "Tekst", ikona: "/Text.svg" },
];

function Footer({ wybrane, wybierzNarzedzie, wybranyStyl, wybierzStyl }: FooterProps) {
  const [isPanelVisible, setPanelVisible] = useState(false);

  const zoom = [
    { id: "Plus", source: "/plus-lg.svg" },
    { id: "Minus", source: "/dash.svg" },
  ];

  return (
    <div id="Footer">
      <div id="Scale">
        {zoom.map((sign) => (
          <img key={sign.id} src={sign.source} alt={sign.id} />
        ))}
      </div>
      <div id="PencilBox">
        {PRZYCISKI.map(({ nazwa, ikona, narzedzie }) => {
          const przycisk = (
            <button
              key={nazwa}
              type="button"
              aria-label={nazwa}
              aria-pressed={narzedzie === wybrane}
              disabled={!narzedzie}
              onClick={() => narzedzie && wybierzNarzedzie(narzedzie)}
            >
              <img src={ikona} alt="" />
            </button>
          );
          if (narzedzie !== "olowek") return przycisk;
          return (
            <div
              key={nazwa}
              className="pencil-container"
              onMouseEnter={() => setPanelVisible(true)}
              onMouseLeave={() => setPanelVisible(false)}
            >
              {przycisk}
              {isPanelVisible && wybrane === "olowek" && (
                <div id="Panel">
                  <div id="Colors">
                    {KOLORY.map(({ nazwa, styl }) => (
                      <button
                        key={nazwa}
                        type="button"
                        aria-label={nazwa}
                        aria-pressed={styl === wybranyStyl}
                        style={{ backgroundColor: `color-mix(in srgb, ${styl.kolor} ${styl.krycie}%, transparent)` }}
                        onClick={() => wybierzStyl(styl)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Whiteboard;
