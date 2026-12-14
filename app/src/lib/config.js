// Tilkobling til PluriDiary-prosjektet i Supabase (samme database som den gamle appen).
// Nøkkelen er den offentlige «anon»-nøkkelen; tilgangen styres av radnivåreglene i databasen.
export const SUPABASE_URL = 'https://xqpzafzggiqixuvbapbj.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhxcHphZnpnZ2lxaXh1dmJhcGJqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwMjg1MjgsImV4cCI6MjExMjYwNDUyOH0.skR36eJ65A2Fh2r_2c4HEi54hR5jlZ4HdbTMVO0erUk';

export const STORAGE_BUCKET = 'family-media';
export const MAX_MEDIA_MB = 300;
export const MAX_MEDIA_BYTES = MAX_MEDIA_MB * 1024 * 1024;
export const RESUMABLE_THRESHOLD = 6 * 1024 * 1024;
export const TUS_CHUNK_SIZE = 6 * 1024 * 1024;
export const SIGNED_URL_SECONDS = 60 * 60 * 6;

// Fase 1 beholder dagens merkelapper. I fase 2 erstattes de av personene i «Min familie».
export const TAGS = [
  { id: 'Felles', label: 'Hele familien', short: 'Felles' },
  { id: 'Liv', label: 'Liv', short: 'Liv' },
  { id: 'Lara', label: 'Lara', short: 'Lara' }
];
export const tagLabel = (id) => TAGS.find((t) => t.id === id)?.label || id || 'Felles';
export const tagKey = (id) => (TAGS.some((t) => t.id === id) ? id.toLowerCase() : 'felles');

export const RECIPE_CATEGORIES = ['Middag', 'Bakst', 'Dessert', 'Frokost & Lunsj', 'Tilbehør', 'Drikke'];

// Demo-modus: ?demo i adressen viser eksempeldata og rører aldri den ekte databasen.
export const DEMO = typeof location !== 'undefined' &&
  (new URLSearchParams(location.search).has('demo') || import.meta.env.VITE_DEMO === '1');
