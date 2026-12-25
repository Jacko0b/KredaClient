/** Wąski panel na środku pustego ekranu: logowanie, zaproszenie, odmowa wejścia na tablicę i nieznany adres. */
import type { ReactNode } from "react";

interface OkienkoProps {
  naglowek: string;
  logo?: boolean;
  children: ReactNode;
}

export function Okienko({ naglowek, logo = false, children }: OkienkoProps) {
  return (
    <main className="srodek">
      <div className="panel okienko">
        <header>
          {logo && <img src="/logo_1.svg" alt="" />}
          <h1>{naglowek}</h1>
        </header>
        {children}
      </div>
    </main>
  );
}
