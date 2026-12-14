// Appens felles tilstand: innlogget bruker, familie, innlegg og oppskrifter.
import { getApi } from './api.js';
import { toast } from './toast.svelte.js';
import { friendlyError } from './utils.js';

export const app = $state({
  phase: 'loading',     // loading | auth | setup | app
  user: null,
  member: null,
  family: null,
  entries: [],
  recipes: [],
  entriesLoaded: false,
  recipesLoaded: false,
  hidden: {},           // id-er som er slettet, men kan angres (vises ikke)
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  demo: false
});

const urlCache = new Map();
let api = null;
let unsubscribe = null;
let reloadTimer = { e: null, r: null };

export async function initApp() {
  api = await getApi();
  app.demo = api.demo;
  window.addEventListener('online', () => (app.online = true));
  window.addEventListener('offline', () => (app.online = false));
  api.onAuthChange(async (event, user) => {
    if (event === 'SIGNED_IN' && user && (!app.user || app.user.id !== user.id)) await onAuthenticated(user);
    if (event === 'SIGNED_OUT') reset();
  });
  const user = await api.getSession();
  if (user) await onAuthenticated(user);
  else app.phase = 'auth';
}

export const useApi = () => api;

async function onAuthenticated(user) {
  app.user = user;
  try {
    const m = await api.getMembership(user.id);
    if (m) await enter(m);
    else app.phase = 'setup';
  } catch (err) {
    app.phase = 'auth';
    toast(friendlyError(err, 'Familieprofilen'));
  }
}

export async function enter({ member, family }) {
  app.member = member;
  app.family = family;
  app.phase = 'app';
  await Promise.all([loadEntries(), loadRecipes()]);
  unsubscribe?.();
  // Endringer fra andre i familien hentes automatisk. Flere raske endringer samles til én oppdatering.
  unsubscribe = api.subscribe(family.id, {
    onEntries: () => { clearTimeout(reloadTimer.e); reloadTimer.e = setTimeout(loadEntries, 400); },
    onRecipes: () => { clearTimeout(reloadTimer.r); reloadTimer.r = setTimeout(loadRecipes, 400); }
  });
}

function reset() {
  unsubscribe?.();
  unsubscribe = null;
  Object.assign(app, { phase: 'auth', user: null, member: null, family: null, entries: [], recipes: [], entriesLoaded: false, recipesLoaded: false, hidden: {} });
}

export async function signOut() {
  await api.signOut();
  reset();
}

async function signPaths(paths) {
  const missing = paths.filter((p) => p && !urlCache.has(p));
  if (missing.length) {
    const signed = await api.signUrls(missing);
    signed.forEach((url, p) => urlCache.set(p, url));
  }
}

export async function loadEntries() {
  if (!app.family) return;
  try {
    const rows = await api.listEntries(app.family.id);
    await signPaths(rows.flatMap((e) => (Array.isArray(e.media) ? e.media.map((m) => m.path) : [])));
    for (const e of rows) {
      if (!Array.isArray(e.media)) e.media = [];
      for (const m of e.media) if (m.path && urlCache.has(m.path)) m.url = urlCache.get(m.path);
    }
    app.entries = rows;
  } catch (err) {
    toast(friendlyError(err, 'Innleggene'));
  } finally {
    app.entriesLoaded = true;
  }
}

export async function loadRecipes() {
  if (!app.family) return;
  try {
    const rows = await api.listRecipes(app.family.id);
    await signPaths(rows.map((r) => r.image_path).filter(Boolean));
    for (const r of rows) if (r.image_path && urlCache.has(r.image_path)) r.image_url = urlCache.get(r.image_path);
    app.recipes = rows;
  } catch (err) {
    toast(friendlyError(err, 'Oppskriftene'));
  } finally {
    app.recipesLoaded = true;
  }
}

export function forgetUrls(paths) { paths.forEach((p) => urlCache.delete(p)); }

export const visibleEntries = () => app.entries.filter((e) => !app.hidden[e.id]);
export const visibleRecipes = () => app.recipes.filter((r) => !app.hidden[r.id]);

// Sletting med angre: innholdet skjules straks, og slettes for godt først når
// angre-meldingen forsvinner. Lukkes appen før det, blir ingenting slettet.
export function deleteWithUndo({ id, label, perform }) {
  app.hidden[id] = true;
  toast(`${label} slettet`, {
    actionLabel: 'Angre',
    onAction: () => { delete app.hidden[id]; toast(`${label} er tilbake`); },
    onTimeout: async () => {
      try {
        await perform();
      } catch (err) {
        delete app.hidden[id];
        toast(friendlyError(err, label));
      }
    }
  });
}
