/** Konfiguracja Vite i Vitest: budowanie klienta, serwer deweloperski na porcie 8080 i testy w jsdom. */
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react()],
    server: {
        host: true, // w kontenerze strona musi być widoczna spoza niego
        port: 8080,
    },
    test: {
        globals: true, // Testing Library sama sprząta po teście tylko wtedy, gdy widzi globalne afterEach
        environment: 'jsdom',
    },
});
