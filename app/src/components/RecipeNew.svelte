<script>
  import { ScanText, Pencil } from '@lucide/svelte';
  import Sheet from './Sheet.svelte';
  import { closeOverlay, openOverlay } from '../lib/router.svelte.js';
  async function then(fn) { await closeOverlay(); fn(); }
  function onFile(e) {
    const f = e.currentTarget.files?.[0];
    if (f) then(() => openOverlay('recipe-edit', { scanFile: f }));
  }
</script>

<Sheet title="Ny oppskrift" size="auto">
  <ul class="list">
    <li>
      <label class="list-row">
        <ScanText size={22} aria-hidden="true" />
        <span class="grow">Skann bilde av oppskrift<span class="sub">Ta bilde av en bok eller lapp. Teksten leses av automatisk, og du kontrollerer før lagring.</span></span>
        <input type="file" accept="image/*" class="sr-only" onchange={onFile} />
      </label>
    </li>
    <li><button class="list-row" onclick={() => then(() => openOverlay('recipe-edit', {}))}><Pencil size={22} aria-hidden="true" /><span class="grow">Skriv inn selv</span></button></li>
  </ul>
</Sheet>

<style>
  ul { margin: calc(-1 * var(--s4)); }
  label.list-row:focus-within { outline: 3px solid var(--focus); outline-offset: -3px; }
</style>
