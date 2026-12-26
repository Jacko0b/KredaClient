/** Nick patrzącej osoby z dopiskiem „(to Ty)”. Osobne elementy, żeby przy braku miejsca skracał się tylko nick. */
export function MojNick({ nick }: { nick: string }) {
  return (
    <span className="moj-nick">
      {/* Spacja rozdziela napisy w tekście i dla czytnika ekranu; w układzie flex nie zajmuje miejsca. */}
      <span>{nick}</span> <span>(to Ty)</span>
    </span>
  );
}
