/** Czytanie i składanie bajtów, wspólne dla formatów obrazów i bloku EXIF. */

export function napis(bajty: Uint8Array, od: number, ile: number): string {
  return String.fromCharCode(...bajty.subarray(od, od + ile));
}

export function widokDanych({ buffer, byteOffset, byteLength }: Uint8Array): DataView {
  return new DataView(buffer, byteOffset, byteLength);
}

export function polacz(czesci: Uint8Array[]): Uint8Array {
  const calosc = new Uint8Array(czesci.reduce((suma, { length }) => suma + length, 0));
  let miejsce = 0;
  for (const czesc of czesci) {
    calosc.set(czesc, miejsce);
    miejsce += czesc.length;
  }
  return calosc;
}

export const bajtyNapisu = (tekst: string) => Uint8Array.from(tekst, (znak) => znak.charCodeAt(0));
