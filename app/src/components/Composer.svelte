<script>
  // Skriveark for nytt minne og for redigering av et innlegg.
  import { onMount } from 'svelte';
  import { ImagePlus, Camera, MapPin, X, Calendar, Check } from '@lucide/svelte';
  import Sheet from './Sheet.svelte';
  import { people, entryPersonIds, tagFor, personsEnabled, colorKey } from '../lib/people.svelte.js';
  import { app, useApi, loadEntries, forgetUrls } from '../lib/state.svelte.js';
  import { closeOverlay } from '../lib/router.svelte.js';
  import { settings } from '../lib/settings.svelte.js';
  import { toast } from '../lib/toast.svelte.js';
  import { filesToMediaItems, uploadMediaItems } from '../lib/media.js';
  import { toLocalInput, friendlyError, reverseGeocode, isVideo, vibrate, plural } from '../lib/utils.js';

  let { entry = null, initialFiles = null } = $props();
  const editing = !!entry;
  const DRAFT = 'pluridiary_draft';

  let text = $state(entry?.text ?? (editing ? '' : localStorage.getItem(DRAFT) || ''));
  let selected = $state(entry ? [...entryPersonIds(entry)] : []);
  const original = entry ? entryPersonIds(entry).slice().sort().join() : '';
  function toggle(id) {
    if (!personsEnabled()) { selected = selected[0] === id ? [] : [id]; return; } // gammel database: én merkelapp
    selected = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
  }
  let when = $state(toLocalInput(entry?.entry_date));
  let location = $state(entry?.location ? { ...entry.location } : null);
  let kept = $state(editing ? (entry.media || []).map((m) => ({ ...m })) : []);
  let removedPaths = [];
  let fresh = $state([]);
  let locBusy = $state(false);
  let saving = $state(false);
  let progress = $state(null);
  let status = $state('');
  let fileInput, cameraInput;
  let saved = false;

  const dirty = $derived(editing
    ? text !== (entry.text || '') || selected.slice().sort().join() !== original || fresh.length > 0 || kept.length !== (entry.media || []).length
    : text.trim().length > 0 || fresh.length > 0);

  $effect(() => {
    if (!editing) { try { if (text) localStorage.setItem(DRAFT, text); else localStorage.removeItem(DRAFT); } catch (_) {} }
  });

  onMount(() => {
    if (initialFiles?.length) onFiles(initialFiles);
    if (!editing && settings.autoLocation && !location) addLocation();
    return () => {
      fresh.forEach((m) => URL.revokeObjectURL(m.previewUrl));
      if (!saved && !editing && text.trim()) toast('Utkastet er lagret til neste gang');
    };
  });

  async function onFiles(files) {
    if (!files?.length) return;
    status = 'Gjør klar bilder…';
    const items = await filesToMediaItems(files);
    fresh.push(...items);
    status = items.length ? `${plural(items.length, 'fil', 'filer')} lagt til` : '';
    if (fileInput) fileInput.value = '';
    if (cameraInput) cameraInput.value = '';
  }

  function removeKept(i) {
    const [m] = kept.splice(i, 1);
    if (m?.path) removedPaths.push(m.path);
    status = 'Fjernet. Endringen lagres når du trykker Lagre.';
  }
  function removeFresh(i) {
    const [m] = fresh.splice(i, 1);
    if (m) URL.revokeObjectURL(m.previewUrl);
    status = 'Fjernet';
  }

  function addLocation() {
    if (!navigator.geolocation) { toast('Telefonen eller nettleseren kan ikke dele posisjon.'); return; }
    locBusy = true;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude: lat, longitude: lon } = pos.coords;
      const name = (await reverseGeocode(lat, lon)) || `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
      location = { lat, lon, name };
      locBusy = false;
    }, () => {
      locBusy = false;
      toast('Fikk ikke tak i posisjonen. Sjekk at appen har lov til å bruke sted i innstillingene på telefonen.');
    }, { timeout: 10000 });
  }

  async function save() {
    if (!text.trim() && kept.length === 0 && fresh.length === 0) {
      toast('Skriv noe eller legg til et bilde først');
      return;
    }
    const api = useApi();
    const entryDate = when ? new Date(when).toISOString() : new Date().toISOString();
    saving = true;
    try {
      if (!editing) {
        // Uten bilder: vis innlegget med en gang, og lagre i bakgrunnen
        if (!fresh.length) {
          const row = baseRow(entryDate, []);
          const temp = { ...row, id: 'tmp-' + Date.now(), pending: true };
          app.entries = [temp, ...app.entries].sort((a, b) => b.entry_date.localeCompare(a.entry_date));
          saved = true;
          try { localStorage.removeItem(DRAFT); } catch (_) {}
          closeOverlay();
          vibrate();
          try {
            await api.insertEntry(row);
            toast('Minnet er lagret');
          } catch (err) {
            app.entries = app.entries.filter((e) => e.id !== temp.id);
            try { localStorage.setItem(DRAFT, row.text); } catch (_) {}
            toast(friendlyError(err, 'Minnet') + ' Teksten ligger som utkast.');
          }
          await loadEntries();
          return;
        }
        progress = 0;
        const uploaded = await uploadMediaItems(api, app.family.id, fresh, (p) => (progress = p));
        progress = null;
        await api.insertEntry(baseRow(entryDate, uploaded));
        saved = true;
        try { localStorage.removeItem(DRAFT); } catch (_) {}
        toast('Minnet er lagret');
      } else {
        const added = fresh.length;
        const removed = (entry.media || []).length - kept.length;
        const history = Array.isArray(entry.edit_history) ? [...entry.edit_history] : [];
        const item = { editedAt: new Date().toISOString(), editedBy: app.member.display_name, previousText: entry.text };
        if (added || removed) item.mediaChange = 'Bilder/video: ' + [added && `${added} lagt til`, removed && `${removed} fjernet`].filter(Boolean).join(', ');
        history.push(item);
        progress = added ? 0 : null;
        const uploaded = await uploadMediaItems(api, app.family.id, fresh, (p) => (progress = p));
        progress = null;
        const media = kept.map(({ url, ...rest }) => rest).concat(uploaded);
        try {
          const patch = { text: text.trim(), tag: tagFor(selected), entry_date: entryDate, media, location, edit_history: history };
          if (personsEnabled()) patch.person_ids = selected;
          await api.updateEntry(entry.id, patch);
        } catch (err) {
          await api.removeFiles(uploaded.map((u) => u.path)).catch(() => {});
          throw err;
        }
        if (removedPaths.length) { await api.removeFiles(removedPaths).catch(() => {}); forgetUrls(removedPaths); }
        saved = true;
        toast(added ? `Lagret, ${plural(added, 'fil', 'filer')} lagt til` : 'Endringene er lagret');
      }
      vibrate();
      closeOverlay();
      await loadEntries();
    } catch (err) {
      toast(friendlyError(err, editing ? 'Endringene' : 'Minnet'));
    } finally {
      saving = false;
      progress = null;
    }
  }

  function baseRow(entryDate, media) {
    const row = {
      family_id: app.family.id,
      user_id: app.user.id,
      author_name: app.member.display_name,
      tag: tagFor(selected),
      text: text.trim(),
      media,
      location,
      edit_history: [],
      entry_date: entryDate
    };
    if (personsEnabled()) row.person_ids = [...selected];
    return row;
  }
</script>

<Sheet title={editing ? 'Rediger minne' : 'Nytt minne'} initialFocus={initialFiles ? 'h2' : 'textarea'}>
  {#snippet actions()}
    <button class="btn btn-primary save-top" onclick={save} disabled={saving || (!dirty && editing)}>
      {#if saving}<span class="spinner" aria-hidden="true"></span>{/if}
      {progress != null ? `${progress} %` : 'Lagre'}
    </button>
  {/snippet}

  <fieldset class="who">
    <legend class="label">Hvem gjelder minnet?{#if personsEnabled()} <span class="hint">Velg én eller flere</span>{/if}</legend>
    <div class="chips">
      <button type="button" class="chip tagchip pc-felles" aria-pressed={selected.length === 0} onclick={() => (selected = [])}>
        {#if selected.length === 0}<Check size={16} aria-hidden="true" />{/if}Hele familien
      </button>
      {#each people() as p (p.id)}
        <button type="button" class="chip tagchip pc-{colorKey(p)}" aria-pressed={selected.includes(p.id)} onclick={() => toggle(p.id)}>
          {#if selected.includes(p.id)}<Check size={16} aria-hidden="true" />{/if}{p.name}
        </button>
      {/each}
    </div>
  </fieldset>

  <label class="sr-only" for="composer-text">Hva har skjedd?</label>
  <textarea id="composer-text" class="text" bind:value={text} placeholder="Hva har skjedd i dag? Et øyeblikk, et sitat, en milepæl…" rows="7"></textarea>

  {#if kept.length || fresh.length}
    <ul class="thumbs" aria-label="Bilder og video i minnet">
      {#each kept as m, i (m.path || i)}
        <li class="th">
          {#if m.url}{#if isVideo(m)}<video src={m.url} muted playsinline preload="metadata"></video>{:else}<img src={m.url} alt="" />{/if}{:else}<span class="missing">Fil</span>{/if}
          <button class="rm" onclick={() => removeKept(i)} aria-label="Fjern {isVideo(m) ? 'video' : 'bilde'} {i + 1}"><X size={16} aria-hidden="true" /></button>
        </li>
      {/each}
      {#each fresh as m, i (m.previewUrl)}
        <li class="th">
          {#if isVideo(m)}<video src={m.previewUrl} muted playsinline></video>{:else}<img src={m.previewUrl} alt="" />{/if}
          <span class="new">Ny</span>
          <button class="rm" onclick={() => removeFresh(i)} aria-label="Fjern nytt {isVideo(m) ? 'video' : 'bilde'} {i + 1}"><X size={16} aria-hidden="true" /></button>
        </li>
      {/each}
    </ul>
  {/if}
  <p class="sr-only" aria-live="polite">{status}</p>

  {#if progress != null}
    <div class="progress" role="progressbar" aria-label="Laster opp" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100"><span style="width:{progress}%"></span></div>
  {/if}

  <div class="meta">
    <label class="meta-row">
      <Calendar size={20} aria-hidden="true" />
      <span class="sr-only">Dato og klokkeslett</span>
      <input type="datetime-local" class="input dt" bind:value={when} />
    </label>
    {#if location}
      <div class="meta-row loc">
        <MapPin size={20} aria-hidden="true" />
        <span class="grow">{location.name}</span>
        <button class="icon-btn" onclick={() => (location = null)} aria-label="Fjern sted"><X size={18} aria-hidden="true" /></button>
      </div>
    {/if}
  </div>

  {#snippet footer()}
    <div class="tools">
      <button class="btn btn-secondary" onclick={() => fileInput.click()}><ImagePlus size={20} aria-hidden="true" /> Bilder</button>
      <button class="btn btn-secondary" onclick={() => cameraInput.click()}><Camera size={20} aria-hidden="true" /> Kamera</button>
      {#if !location}
        <button class="btn btn-secondary" onclick={addLocation} disabled={locBusy}>
          {#if locBusy}<span class="spinner" aria-hidden="true"></span> Henter…{:else}<MapPin size={20} aria-hidden="true" /> Sted{/if}
        </button>
      {/if}
    </div>
    <input bind:this={fileInput} type="file" accept="image/*,video/*" multiple hidden onchange={(e) => onFiles(e.currentTarget.files)} />
    <input bind:this={cameraInput} type="file" accept="image/*" capture="environment" hidden onchange={(e) => onFiles(e.currentTarget.files)} />
  {/snippet}
</Sheet>

<style>
  .save-top { min-height: 2.5rem; padding: 0 var(--s4); }
  .who { border: none; padding: 0; margin: 0 0 var(--s3); }
  .who legend { margin-bottom: var(--s2); padding: 0; }
  .tagchip[aria-pressed='true'] { color: var(--on-tag); border-color: transparent; background: var(--pc); }
  .who .hint { font-weight: 400; margin-left: var(--s1); }
  .text {
    width: 100%; border: none; background: transparent; resize: none; outline: none;
    font-family: var(--font-entry); font-size: 1.125rem; line-height: 1.7; color: var(--text);
    min-height: 10rem; padding: var(--s2) 0;
  }
  .text:focus-visible { outline: none; }
  .thumbs { list-style: none; padding: 0; margin: var(--s3) 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(6rem, 1fr)); gap: var(--s2); }
  .th { position: relative; aspect-ratio: 1; border-radius: var(--radius-s); overflow: hidden; background: var(--surface-2); }
  .th img, .th video { width: 100%; height: 100%; object-fit: cover; }
  .missing { display: flex; align-items: center; justify-content: center; height: 100%; font-size: var(--fs-xs); color: var(--text-3); }
  .rm { position: absolute; top: 4px; right: 4px; width: 2.25rem; height: 2.25rem; border-radius: 50%; border: none; background: rgba(0,0,0,.65); color: #fff; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .new { position: absolute; left: 4px; bottom: 4px; background: var(--success); color: #fff; font-size: 0.75rem; font-weight: 700; padding: 1px 8px; border-radius: 999px; }
  .progress { height: 6px; background: var(--surface-3); border-radius: 999px; overflow: hidden; margin: var(--s3) 0; }
  .progress span { display: block; height: 100%; background: var(--accent); transition: width 200ms; }
  .meta { display: flex; flex-direction: column; gap: var(--s2); border-top: 1px solid var(--border); padding-top: var(--s3); margin-top: var(--s2); color: var(--text-2); }
  .meta-row { display: flex; align-items: center; gap: var(--s3); min-height: var(--tap); }
  .meta-row .grow { flex: 1; }
  .dt { max-width: 16rem; }
  .tools { display: flex; gap: var(--s2); width: 100%; overflow-x: auto; }
  .tools .btn { flex: 1; min-width: max-content; padding: 0 var(--s3); }
</style>
