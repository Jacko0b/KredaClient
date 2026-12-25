/** Konfiguracja Vite i Vitest: budowanie klienta, tryb programisty z API przekazywanym do serwera i testy w jsdom. */
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react()],
    server: {
        host: '127.0.0.1', // sam "localhost" bywa tylko adresem IPv6
        port: 8080,
        strictPort: true, // serwer przyjmuje zmiany tylko z adresu, który ma w KREDA_ADRESY
        proxy: { '/api': { target: `http://localhost:${process.env.PORT_SERWERA ?? 5000}`, ws: true } },
    },
    test: {
        globals: true, // Testing Library sama sprząta po teście tylko wtedy, gdy widzi globalne afterEach
        environment: 'jsdom',
    },
});
