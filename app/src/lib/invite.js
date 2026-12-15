// Invitasjonslenker: https://…/Familiedagbok/#/invitasjon/<kode>
const KEY = 'pluridiary_invite';
export const inviteUrl = (token) => `${location.origin}${location.pathname}#/invitasjon/${token}`;

// Leser en invitasjon fra adressen, tar vare på den og fjerner den fra adressefeltet
export function captureInvite() {
  const m = location.hash.match(/^#\/invitasjon\/([A-Za-z0-9]+)/);
  if (m) {
    try { localStorage.setItem(KEY, m[1]); } catch (_) {}
    history.replaceState({ depth: 0 }, '', '#/dagbok');
  }
}
export function pendingInvite() { try { return localStorage.getItem(KEY); } catch { return null; } }
export function clearInvite() { try { localStorage.removeItem(KEY); } catch (_) {} }

export async function shareOrCopy(url, text) {
  if (navigator.share) {
    try { await navigator.share({ title: 'Bli med i familiedagboken', text, url }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancelled'; }
  }
  await navigator.clipboard.writeText(url);
  return 'copied';
}
