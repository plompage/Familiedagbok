# PluriDiary 2.0

Ny versjon av familiedagboken, bygd med Vite og Svelte 5.

- Kildekoden ligger her i `app/`.
- `npm install` og deretter `./deploy.sh` bygger appen og legger den i roten av repoet, som GitHub Pages serverer.
- Den gamle appen ligger som reserve i `/gammel/` og bruker samme Supabase-database.
- `/beta/` sender videre til hovedadressen.
- Legg til `?demo` i adressen for å se appen med eksempeldata uten å røre den ekte databasen.

Struktur:
- `src/lib/` – datalag (`api.js`, `mock.js`), tilstand, innstillinger, ruter, toast, hjelpefunksjoner
- `src/components/` – ark, kort, skriveark, bildevisning, kokebok-ark
- `src/views/` – fanene og undersidene (Dagbok, Album, Kokebok, Meg, Innstillinger, PDF, Import, Hjelp)
