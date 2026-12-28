/** Zleca zmniejszenie obrazu osobnemu wątkowi i czeka na gotowy plik. */

export interface Zmniejszenie {
  bitmapa: ImageBitmap;
  szerokosc: number;
  wysokosc: number;
  typ: string;
}

/** Oddaje bitmapę wątkowi, więc po wywołaniu nie da się już z niej korzystać. */
export async function zmniejszony(zlecenie: Zmniejszenie): Promise<Blob> {
  const watek = new Worker(new URL("./zmniejszanie.worker.ts", import.meta.url), { type: "module" });
  try {
    return await new Promise((gotowy, nieudany) => {
      watek.onmessage = ({ data }: MessageEvent<Blob>) => gotowy(data);
      watek.onerror = nieudany;
      watek.postMessage(zlecenie, [zlecenie.bitmapa]);
    });
  } finally {
    watek.terminate();
  }
}
