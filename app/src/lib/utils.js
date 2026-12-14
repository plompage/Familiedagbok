const LOCALE = 'nb-NO';

export function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }) +
    ' kl. ' + d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
}
export function formatDateShort(iso) {
  return new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
}
export function formatDayMonth(iso) {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(LOCALE, sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
}
export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
}
export function monthKey(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
export function monthLabel(iso) {
  return capitalize(new Date(iso).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' }));
}
export function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }

export function toLocalInput(iso) {
  const d = iso ? new Date(iso) : new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function debounce(fn, ms = 200) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

export function compressImageToBlob(file, maxDim, quality) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) { height = Math.round(height * maxDim / width); width = maxDim; }
        else { width = Math.round(width * maxDim / height); height = maxDim; }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => resolve(b || null), 'image/jpeg', quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

export function guessExtension(mime, filename) {
  if (filename && filename.includes('.')) return filename.split('.').pop().toLowerCase();
  if (!mime) return 'jpg';
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('mp4')) return 'mp4';
  if (mime.includes('quicktime') || mime.includes('mov')) return 'mov';
  return 'jpg';
}

export const isVideo = (m) => !!m?.type?.startsWith('video/');

export function plural(n, one, many) { return `${n} ${n === 1 ? one : many}`; }

// Gjør tekniske feilmeldinger om til vanlig norsk med et forslag til hva man kan gjøre.
export function friendlyError(err, what = 'Det') {
  const msg = String(err?.message || err || '');
  if (/Failed to fetch|NetworkError|network|offline|Load failed/i.test(msg) || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return `${what} ble ikke lagret fordi telefonen mistet nettet. Sjekk tilkoblingen og prøv igjen.`;
  }
  if (/JWT|expired|not authenticated|logget ut/i.test(msg)) {
    return 'Du er blitt logget ut. Logg inn på nytt og prøv igjen.';
  }
  if (/maximum allowed size|Payload too large|413|exceeded/i.test(msg)) {
    return 'Filen er for stor til å lastes opp. Prøv et kortere videoklipp eller et mindre bilde.';
  }
  if (/permission|policy|denied|row-level/i.test(msg)) {
    return 'Du har ikke tilgang til å gjøre dette. Spør den som er admin i familien.';
  }
  return msg ? `Noe gikk galt: ${msg}` : 'Noe gikk galt. Prøv igjen om litt.';
}

export function translateAuthError(msg) {
  if (!msg) return 'Noe gikk galt. Prøv igjen.';
  if (msg.includes('Invalid login credentials')) return 'Feil e-postadresse eller passord. Sjekk skrivemåten, eller trykk «Glemt passord?».';
  if (msg.includes('User already registered')) return 'Denne e-postadressen er allerede registrert. Velg «Logg inn».';
  if (msg.includes('Password should be at least')) return 'Passordet må ha minst 6 tegn.';
  if (msg.includes('Email not confirmed')) return 'E-postadressen er ikke bekreftet ennå. Sjekk innboksen din for en lenke.';
  if (/rate limit/i.test(msg)) return 'For mange forsøk. Vent et par minutter og prøv igjen.';
  return friendlyError(msg);
}

export function sanitizePdfText(str) {
  return String(str || '').replace(/[^\u0009\u000A\u000D -ÿ–—‘-”…]/g, '');
}

export async function reverseGeocode(lat, lon) {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=no`);
    const geo = await res.json();
    const a = geo.address || {};
    const parts = [a.suburb || a.neighbourhood || a.village || a.town || a.city || a.municipality, a.country].filter(Boolean);
    return parts.length ? parts.join(', ') : null;
  } catch { return null; }
}

export function vibrate(ms = 10) {
  try { if (document.documentElement.dataset.haptics === 'on') navigator.vibrate?.(ms); } catch (_) {}
}
