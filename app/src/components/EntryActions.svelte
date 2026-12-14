<script>
  // Valg for ett innlegg. «Legg til bilder» er en ekte filvelger-knapp, slik at
  // iPhone åpner bildevalget direkte fra trykket.
  import { Pencil, ImagePlus, History, Trash2, Share } from '@lucide/svelte';
  import Sheet from './Sheet.svelte';
  import { closeOverlay, openOverlay } from '../lib/router.svelte.js';
  import { app, useApi, deleteWithUndo, loadEntries, forgetUrls } from '../lib/state.svelte.js';
  import { formatDateShort } from '../lib/utils.js';

  let { entry } = $props();
  const hasHistory = Array.isArray(entry.edit_history) && entry.edit_history.length > 0;
  const canShare = typeof navigator !== 'undefined' && !!navigator.share && !!entry.text;

  async function then(fn) { await closeOverlay(); fn(); }

  function edit() { then(() => openOverlay('composer', { entry })); }
  function onFiles(e) {
    const files = Array.from(e.currentTarget.files || []);
    if (files.length) then(() => openOverlay('composer', { entry, initialFiles: files }));
  }
  function history() { then(() => openOverlay('history', { entry })); }
  function share() {
    then(() => navigator.share({ title: 'Minne fra ' + formatDateShort(entry.entry_date), text: entry.text }).catch(() => {}));
  }
  function remove() {
    then(() => deleteWithUndo({
      id: entry.id,
      label: 'Innlegget',
      perform: async () => {
        const api = useApi();
        const paths = (entry.media || []).map((m) => m.path).filter(Boolean);
        await api.deleteEntry(entry.id);
        if (paths.length) { await api.removeFiles(paths).catch(() => {}); forgetUrls(paths); }
        await loadEntries();
      }
    }));
  }
</script>

<Sheet title="Minne fra {formatDateShort(entry.entry_date)}" size="auto">
  <ul class="list">
    <li><button class="list-row" onclick={edit}><Pencil size={22} aria-hidden="true" /><span class="grow">Rediger</span></button></li>
    <li>
      <label class="list-row">
        <ImagePlus size={22} aria-hidden="true" /><span class="grow">Legg til bilder eller video</span>
        <input type="file" accept="image/*,video/*" multiple class="sr-only" onchange={onFiles} />
      </label>
    </li>
    {#if canShare}
      <li><button class="list-row" onclick={share}><Share size={22} aria-hidden="true" /><span class="grow">Del teksten</span></button></li>
    {/if}
    {#if hasHistory}
      <li><button class="list-row" onclick={history}><History size={22} aria-hidden="true" /><span class="grow">Se redigeringshistorikk</span></button></li>
    {/if}
    <li><button class="list-row danger" onclick={remove}><Trash2 size={22} aria-hidden="true" /><span class="grow">Slett<span class="sub">Du kan angre i noen sekunder etterpå</span></span></button></li>
  </ul>
</Sheet>

<style>
  ul { margin: calc(-1 * var(--s4)); }
  .danger { color: var(--danger); font-weight: 600; }
  label.list-row:focus-within { outline: 3px solid var(--focus); outline-offset: -3px; }
</style>
