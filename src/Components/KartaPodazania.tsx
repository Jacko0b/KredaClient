/** Karta pod zwiniętą listą osób: za kim podążam i przycisk, który to kończy. */
export function KartaPodazania({ nick, zakoncz }: { nick: string; zakoncz: () => void }) {
  return (
    <div className="panel podazanie">
      <img src="/oko-pelne.svg" alt="" />
      <span className="nick">{nick}</span>
      <button className="przycisk" aria-label="Zakończ podążanie" onClick={zakoncz}>Zakończ</button>
    </div>
  );
}
