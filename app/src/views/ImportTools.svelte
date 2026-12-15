<script>
  import TopBar from '../components/TopBar.svelte';
  import { app, useApi, loadEntries } from '../lib/state.svelte.js';
  import { navigate } from '../lib/router.svelte.js';
  import { toast } from '../lib/toast.svelte.js';
  import { guessExtension, reverseGeocode, friendlyError } from '../lib/utils.js';

  let file = $state(null);
  let replacePrev = $state(true);
  let busy = $state(false);
  let pct = $state(0);
  let status = $state('');

  function extractLocation(old) {
    const l = old.location;
    if (l && typeof l === 'object') {
      const lat = l.lat ?? l.latitude, lon = l.lon ?? l.lng ?? l.longitude;
      const name = l.name || l.label || l.place || l.address || (lat != null && lon != null ? `${Number(lat).toFixed(4)}, ${Number(lon).toFixed(4)}` : '');
      if (name || (lat != null && lon != null)) return { lat: lat ?? null, lon: lon ?? null, name };
    }
    if (typeof l === 'string' && l.trim()) return { lat: old.lat ?? null, lon: old.lon ?? old.lng ?? null, name: l.trim() };
    if (old.place || old.placeName || old.lat != null) {
      const lat = old.lat ?? old.latitude ?? null, lon = old.lon ?? old.lng ?? old.longitude ?? null;
      const name = old.place || old.placeName || (lat != null && lon != null ? `${Number(lat).toFixed(4)}, ${Number(lon).toFixed(4)}` : '');
      if (name) return { lat, lon, name };
    }
    return null;
  }
  function extractMedia(old) {
    const raw = old.media || old.images || old.photos || old.attachments || [];
    if (!Array.isArray(raw)) return [];
    const out = [];
    raw.forEach((it, i) => {
      if (typeof it === 'string' && it.length > 50) out.push({ rawData: it, type: 'image/jpeg', name: `bilde_${i}.jpg` });
      else if (it && typeof it === 'object') {
        const d = it.data || it.dataUrl || it.url || it.src || it.base64 || it.content;
        if (typeof d === 'string' && d.length > 50) out.push({ rawData: d, type: it.type || it.mimeType || 'image/jpeg', name: it.name || it.fileName || `media_${i}.jpg` });
      }
    });
    return out;
  }
  function toBlob(raw, mime) {
    let b64 = raw, type = mime || 'image/jpeg';
    if (raw.startsWith('data:')) { const [h, d] = raw.split(','); type = h.match(/:(.*?);/)?.[1] || type; b64 = d; }
    const bin = atob(b64.replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type });
  }

  async function runImport() {
    if (!file) { toast('Velg sikkerhetskopien (JSON-filen) først'); return; }
    const api = useApi();
    busy = true; pct = 0; status = 'Leser filen…';
    try {
      const parsed = JSON.parse(await file.text());
      const olds = Array.isArray(parsed) ? parsed : (parsed.entries || []);
      if (!olds.length) throw new Error('Fant ingen innlegg i filen.');
      if (replacePrev && app.entries.length) {
        status = 'Rydder bort forrige import…';
        const dates = new Set(olds.map((o) => o.date || o.entry_date).filter(Boolean));
        for (const e of app.entries.filter((e) => dates.has(e.entry_date))) await api.deleteEntry(e.id);
      }
      let n = 0, media = 0, locs = 0;
      for (let i = 0; i < olds.length; i++) {
        const old = olds[i];
        pct = Math.round(((i + 1) / olds.length) * 100);
        status = `Importerer minne ${i + 1} av ${olds.length} (${media} bilder og videoer så langt)…`;
        const up = [];
        const cands = extractMedia(old);
        for (let k = 0; k < cands.length; k++) {
          const m = cands[k];
          try {
            if (/^https?:\/\//.test(m.rawData)) { up.push({ url: m.rawData, type: m.type, name: m.name }); media++; continue; }
            const blob = toBlob(m.rawData, m.type);
            const ext = guessExtension(blob.type, m.name);
            const path = `${app.family.id}/imported_${Date.now()}_${i}_${k}.${ext}`;
            await api.uploadFile(path, blob, blob.type);
            up.push({ path, type: blob.type, name: m.name || `media_${k}.${ext}` });
            media++;
          } catch (_) {}
        }
        const loc = extractLocation(old);
        if (loc) locs++;
        await api.insertEntry({
          family_id: app.family.id, user_id: app.user.id,
          author_name: old.author || old.author_name || app.member.display_name,
          tag: ['Felles', 'Liv', 'Lara'].includes(old.tag) ? old.tag : 'Felles',
          text: old.text || '', media: up, location: loc,
          edit_history: Array.isArray(old.editHistory) ? old.editHistory : (Array.isArray(old.edit_history) ? old.edit_history : []),
          entry_date: old.date || old.entry_date || new Date().toISOString()
        });
        n++;
      }
      status = `Ferdig. Importerte ${n} minner, ${media} bilder og videoer og ${locs} steder.`;
      toast(`${n} minner importert`);
      await loadEntries();
    } catch (err) {
      status = 'Importen stoppet: ' + (err.message || err);
    } finally { busy = false; }
  }

  async function fixPlaces() {
    const re = /^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/;
    const targets = app.entries.filter((e) => e.location && e.location.lat != null && e.location.lon != null && (!e.location.name || re.test(e.location.name.trim())));
    if (!targets.length) { toast('Alle steder har allerede et stedsnavn'); return; }
    busy = true;
    let ok = 0;
    for (let i = 0; i < targets.length; i++) {
      const e = targets[i];
      pct = Math.round(((i + 1) / targets.length) * 100);
      status = `Slår opp stedsnavn ${i + 1} av ${targets.length}…`;
      const name = await reverseGeocode(e.location.lat, e.location.lon);
      if (name) { try { await useApi().updateEntry(e.id, { location: { ...e.location, name } }); ok++; } catch (err) { status = friendlyError(err); } }
      await new Promise((r) => setTimeout(r, 1100));
    }
    status = `Ferdig. Oppdaterte ${ok} av ${targets.length} stedsnavn.`;
    busy = false;
    await loadEntries();
  }
</script>

<TopBar wide title="Import og stedsverktøy" back={() => navigate('meg')} />

<div class="page narrowdesk">
  <h2 class="section-title">Importer sikkerhetskopi</h2>
  <div class="card box">
    <p>Henter inn minner fra en JSON-fil fra den første versjonen av dagboken, med bilder og steder.</p>
    <div class="field">
      <label for="imp-file">Velg fil</label>
      <input id="imp-file" type="file" accept=".json,application/json" class="input" onchange={(e) => (file = e.currentTarget.files?.[0] || null)} />
    </div>
    <label class="check"><input type="checkbox" bind:checked={replacePrev} /> Erstatt minner fra en tidligere import med samme dato</label>
    <button class="btn btn-primary" onclick={runImport} disabled={busy}>Start import</button>
  </div>

  <h2 class="section-title">Stedsnavn</h2>
  <div class="card box">
    <p>Gjør koordinater om til stedsnavn, f.eks. «61.2205, 10.2689» til «Follebu, Norge». Tar omtrent ett sekund per minne.</p>
    <button class="btn btn-secondary" onclick={fixPlaces} disabled={busy}>Finn stedsnavn</button>
  </div>

  {#if busy || status}
    <div class="card box" role="status">
      {#if busy}<div class="progress" role="progressbar" aria-label="Fremdrift" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100"><span style="width:{pct}%"></span></div>{/if}
      <p>{status}</p>
    </div>
  {/if}
</div>

<style>
  .box { padding: var(--s4); display: flex; flex-direction: column; gap: var(--s3); align-items: flex-start; }
  .box p { color: var(--text-2); }
  .field { width: 100%; }
  .check { display: flex; gap: var(--s2); align-items: center; min-height: var(--tap); }
  .check input { width: 1.25rem; height: 1.25rem; accent-color: var(--accent); }
  .progress { width: 100%; height: 6px; background: var(--surface-3); border-radius: 999px; overflow: hidden; }
  .progress span { display: block; height: 100%; background: var(--accent); }
</style>
