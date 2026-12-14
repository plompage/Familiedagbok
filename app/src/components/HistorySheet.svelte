<script>
  import Sheet from './Sheet.svelte';
  import { formatDate } from '../lib/utils.js';
  let { entry } = $props();
  const items = (entry.edit_history || []).slice().reverse();
</script>

<Sheet title="Redigeringshistorikk" size="auto">
  <p class="hint intro">Slik så teksten ut før hver endring. Nyeste øverst.</p>
  <ol class="hist">
    {#each items as h}
      <li class="card">
        <p class="meta">{h.editedBy} · {formatDate(h.editedAt)}</p>
        <p class="prev">{h.previousText || '(tom)'}</p>
        {#if h.mediaChange}<p class="meta">{h.mediaChange}</p>{/if}
      </li>
    {/each}
  </ol>
</Sheet>

<style>
  .intro { margin-bottom: var(--s3); }
  .hist { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--s3); }
  .hist li { padding: var(--s3) var(--s4); }
  .meta { font-size: var(--fs-xs); color: var(--text-3); }
  .prev { font-family: var(--font-entry); white-space: pre-wrap; margin: var(--s1) 0; }
</style>
