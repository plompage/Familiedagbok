<script>
  // Bekreftelse for handlinger som ikke kan angres (f.eks. fjerne et medlem).
  import Sheet from './Sheet.svelte';
  import { closeOverlay } from '../lib/router.svelte.js';
  let { title, message, confirmLabel = 'OK', danger = false, onconfirm } = $props();
  let busy = $state(false);
  async function go() {
    busy = true;
    try { await onconfirm?.(); } finally { busy = false; }
    closeOverlay();
  }
</script>

<Sheet {title} size="auto">
  <p class="msg">{message}</p>
  <div class="acts">
    <button class="btn btn-secondary" onclick={() => closeOverlay()} data-autofocus>Avbryt</button>
    <button class={danger ? 'btn btn-danger' : 'btn btn-primary'} onclick={go} disabled={busy}>{#if busy}<span class="spinner" aria-hidden="true"></span>{/if}{confirmLabel}</button>
  </div>
</Sheet>

<style>
  .msg { color: var(--text-2); margin-bottom: var(--s4); }
  .acts { display: flex; gap: var(--s2); justify-content: flex-end; flex-wrap: wrap; }
</style>
