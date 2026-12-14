// Enkel ruter med adresser i #-delen, og en stabel med ark (overlays).
// Hvert ark får sin egen oppføring i nettleserhistorikken, slik at tilbakeknappen på
// Android og sveip fra kanten på iPhone lukker arket i stedet for appen.
import { settings } from './settings.svelte.js';

export const TABS = ['dagbok', 'album', 'kokebok', 'meg'];
const parse = () => (location.hash.replace(/^#\/?/, '') || '').split('?')[0] || '';

export const route = $state({ path: parse() || settings.startTab || 'dagbok' });
export const overlays = $state([]);
let seq = 0;

export const tab = () => route.path.split('/')[0];

export function navigate(path, { replace = false } = {}) {
  if (path === route.path) return;
  const from = tab();
  const to = path.split('/')[0];
  const isTabSwitch = TABS.includes(to) && !path.includes('/');
  // Bytte mellom faner: tilbake fører til startfanen, deretter ut av appen (som i Android-apper)
  const useReplace = replace || (isTabSwitch && from !== (settings.startTab || 'dagbok') && TABS.includes(from) && !route.path.includes('/'));
  const url = '#/' + path;
  if (useReplace) history.replaceState(history.state, '', url); else history.pushState({ depth: 0 }, '', url);
  route.path = path;
  window.scrollTo({ top: 0 });
}

export function openOverlay(type, props = {}) {
  const o = { id: ++seq, type, props };
  overlays.push(o);
  history.pushState({ depth: overlays.length }, '', location.href);
  return o.id;
}

// Lukker øverste ark via historikken, så tilbakeknappen og lukkeknappen oppfører seg likt
let waiters = [];
export function closeOverlay() {
  if (!overlays.length) return Promise.resolve();
  if ((history.state?.depth || 0) >= overlays.length) {
    const p = new Promise((res) => waiters.push(res));
    history.back();
    // Reserve i tilfelle nettleseren ikke sender popstate
    setTimeout(() => { if (waiters.length) { overlays.pop(); flush(); } }, 400);
    return p;
  }
  overlays.pop();
  return Promise.resolve();
}
function flush() { const w = waiters; waiters = []; w.forEach((r) => r()); }

export function replaceTopOverlay(type, props = {}) {
  if (!overlays.length) return openOverlay(type, props);
  overlays[overlays.length - 1] = { id: ++seq, type, props };
}

if (typeof window !== 'undefined') {
  if (!location.hash) history.replaceState({ depth: 0 }, '', '#/' + route.path);
  window.addEventListener('popstate', (e) => {
    const depth = e.state?.depth || 0;
    while (overlays.length > depth) overlays.pop();
    flush();
    const p = parse();
    if (p && p !== route.path) route.path = p;
  });
}
