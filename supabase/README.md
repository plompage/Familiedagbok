# Databaseendringer

Migreringene kjøres i Supabase → SQL Editor, i datorekkefølge. Hver fil kjøres én gang,
og alt i en fil skjer i én transaksjon: feiler noe, blir ingenting endret.

| Fil | Hva den gjør |
| --- | --- |
| `2026-12-15_fase2_min_familie.sql` | Retter tilgangskontroll for familier og medlemskap, legger til personer («Min familie»), flere personer per innlegg, invitasjonslenker og funksjoner for å opprette og bli med i familie |
