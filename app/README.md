# PluriDiary 2.0 (beta)

Ny versjon av familiedagboken, bygd med Vite og Svelte 5.

- Kildekoden ligger her i `app/`.
- `npm install` og `npm run build` bygger appen til `../beta/`, som GitHub Pages serverer på `/Familiedagbok/beta/`.
- Den gamle appen (`index.html` i roten) er urørt og bruker samme Supabase-database.
- Legg til `?demo` i adressen for å se appen med eksempeldata uten å røre den ekte databasen.

Struktur:
- `src/lib/` – datalag (`api.js`, `mock.js`), tilstand, innstillinger, ruter, toast, hjelpefunksjoner
- `src/components/` – ark, kort, skriveark, bildevisning, kokebok-ark
- `src/views/` – fanene og undersidene (Dagbok, Album, Kokebok, Meg, Innstillinger, PDF, Import, Hjelp)
