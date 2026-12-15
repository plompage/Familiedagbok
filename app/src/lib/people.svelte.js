// Personer i «Min familie», og hjelpere for hvem et innlegg gjelder.
// Er databasen ikke oppdatert ennå (app.persons === null), brukes dagens merkelapper Liv/Lara.
import { app } from './state.svelte.js';

export const COLORS = [
  { key: 'felles', label: 'Terrakotta' },
  { key: 'liv', label: 'Grønn' },
  { key: 'lara', label: 'Lilla' },
  { key: 'blue', label: 'Blå' },
  { key: 'gold', label: 'Gul' },
  { key: 'rose', label: 'Rosa' },
  { key: 'teal', label: 'Turkis' }
];
export const RELATIONS = [
  { key: 'meg', label: 'Meg' },
  { key: 'partner', label: 'Partner' },
  { key: 'barn', label: 'Barn' },
  { key: 'forelder', label: 'Forelder' },
  { key: 'besteforelder', label: 'Besteforelder' },
  { key: 'søsken', label: 'Søsken' },
  { key: 'annen', label: 'Annen' }
];
export const relationLabel = (k) => RELATIONS.find((r) => r.key === k)?.label || 'Annen';

const FALLBACK = [
  { id: 'Liv', name: 'Liv', relation: 'barn', color: 'liv', birth_date: null, user_id: null, archived: false },
  { id: 'Lara', name: 'Lara', relation: 'barn', color: 'lara', birth_date: null, user_id: null, archived: false }
];

export const personsEnabled = () => Array.isArray(app.persons);

// Aktive personer: barn først (de dagboken oftest handler om), deretter de voksne
export function people({ includeArchived = false } = {}) {
  if (!personsEnabled()) return FALLBACK;
  const order = { barn: 0, meg: 1, partner: 2 };
  return app.persons
    .filter((p) => includeArchived || !p.archived)
    .slice()
    .sort((a, b) => (order[a.relation] ?? 3) - (order[b.relation] ?? 3) || a.sort_order - b.sort_order);
}

export function personById(id) {
  if (!personsEnabled()) return FALLBACK.find((p) => p.id === id) || null;
  return app.persons.find((p) => p.id === id) || null;
}

export function colorKey(p) {
  return COLORS.some((c) => c.key === p?.color) ? p.color : 'felles';
}

// Hvem gjelder innlegget? Tom liste = hele familien.
export function entryPersonIds(e) {
  if (!personsEnabled()) return e.tag && e.tag !== 'Felles' ? [e.tag] : [];
  if (Array.isArray(e.person_ids) && e.person_ids.length) return e.person_ids;
  // Innlegg skrevet i den gamle versjonen har bare merkelapp
  if (e.tag && e.tag !== 'Felles') {
    const p = app.persons.find((x) => x.name === e.tag);
    return p ? [p.id] : [];
  }
  return [];
}
export const entryPersons = (e) => entryPersonIds(e).map(personById).filter(Boolean);

// Merkelappen holdes i sync, så den gamle versjonen viser noe fornuftig
export function tagFor(ids) {
  if (ids.length !== 1) return 'Felles';
  const p = personById(ids[0]);
  return p && (p.name === 'Liv' || p.name === 'Lara') ? p.name : 'Felles';
}

export function matchesPerson(e, filter) {
  if (filter === 'Alle') return true;
  const ids = entryPersonIds(e);
  if (filter === 'Felles') return ids.length === 0;
  return ids.includes(filter);
}

// Alder på en gitt dato, f.eks. «1 år og 3 mnd»
export function ageAt(birth, when = new Date()) {
  if (!birth) return '';
  const b = new Date(birth + 'T00:00:00');
  const d = new Date(when);
  let months = (d.getFullYear() - b.getFullYear()) * 12 + (d.getMonth() - b.getMonth());
  if (d.getDate() < b.getDate()) months--;
  if (months < 0) return '';
  if (months < 1) return 'nyfødt';
  if (months < 12) return `${months} mnd`;
  const y = Math.floor(months / 12), m = months % 12;
  if (y < 3 && m) return `${y} år og ${m} mnd`;
  return `${y} år`;
}

export const isAdmin = () => app.member?.role === 'admin';
