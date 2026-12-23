# KredaClient

Strona Kredy, tablicy do wspólnego rysowania. React, TypeScript i Vite.
Budowę klienta opisuje [przegladarka.md](https://github.com/Jacko0b/KredaEnvironment/blob/rozwoj/docs/przegladarka.md).

## Praca nad kodem

Potrzebny jest Node 24 i działający [serwer Kredy](https://github.com/Jacko0b/KredaServer/blob/rozwoj/README.md).

```bash
npm ci
npm run dev      # http://localhost:8080
npm test
npm run lint
npm run build    # gotowa strona w dist/, podaje ją serwer
```

`npm run dev` od razu pokazuje zmiany w kodzie, a `/api` przekazuje do serwera na porcie `PORT_SERWERA`, domyślnie 5000.
Serwer musi mieć wtedy `KREDA_ADRESY=http://localhost:8080`, bo inaczej odrzuci zmiany z tej strony.
