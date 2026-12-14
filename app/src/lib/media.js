import { MAX_MEDIA_BYTES, MAX_MEDIA_MB } from './config.js';
import { compressImageToBlob, guessExtension, isVideo } from './utils.js';
import { settings } from './settings.svelte.js';
import { toast } from './toast.svelte.js';

const QUALITY = { saver: [1080, 0.78], standard: [1400, 0.84], high: [2400, 0.9] };

// Gjør valgte filer om til medieobjekter. Bilder komprimeres, video sjekkes for størrelse.
export async function filesToMediaItems(files) {
  const [maxDim, q] = QUALITY[settings.uploadQuality] || QUALITY.standard;
  const items = [];
  for (const file of Array.from(files || [])) {
    if (file.type.startsWith('image/') || /\.(heic|heif)$/i.test(file.name)) {
      const blob = await compressImageToBlob(file, maxDim, q);
      if (blob) {
        items.push({ file: blob, previewUrl: URL.createObjectURL(blob), type: 'image/jpeg', name: file.name.replace(/\.[^.]+$/, '') + '.jpg' });
      } else if (file.size <= MAX_MEDIA_BYTES) {
        items.push({ file, previewUrl: URL.createObjectURL(file), type: file.type || 'image/heic', name: file.name });
      } else {
        toast(`Bildet er større enn ${MAX_MEDIA_MB} MB og kan ikke lastes opp.`);
      }
    } else if (file.type.startsWith('video/')) {
      if (file.size > MAX_MEDIA_BYTES) {
        toast(`Videoen er ${Math.round(file.size / 1048576)} MB. Grensen er ${MAX_MEDIA_MB} MB, så velg et kortere klipp.`);
        continue;
      }
      items.push({ file, previewUrl: URL.createObjectURL(file), type: file.type, name: file.name });
    }
  }
  return items;
}

// Laster opp alle filene og returnerer det som skal lagres i databasen.
// Går noe galt, slettes filene som allerede ble lastet opp i denne runden.
export async function uploadMediaItems(api, familyId, items, onProgress) {
  const uploaded = [];
  const total = items.reduce((s, m) => s + (m.file?.size || 0), 0) || 1;
  let done = 0;
  for (let i = 0; i < items.length; i++) {
    const m = items[i];
    const path = `${familyId}/${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}.${guessExtension(m.type, m.name)}`;
    try {
      await api.uploadFile(path, m.file, m.type, (sent) => onProgress?.(Math.min(99, Math.round(((done + sent) / total) * 100))));
    } catch (err) {
      if (uploaded.length) await api.removeFiles(uploaded.map((u) => u.path)).catch(() => {});
      throw err;
    }
    done += m.file.size;
    uploaded.push({ path, type: m.type, name: m.name });
  }
  return uploaded;
}

export { isVideo };
