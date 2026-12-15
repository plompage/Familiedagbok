<script>
  import { ArrowLeft } from '@lucide/svelte';
  let { title, subtitle = '', back = null, wide = false, full = false, actions, children } = $props();
  let h = $state(0);
  // Månedsoverskrifter festes rett under toppfeltet, uansett tekststørrelse
  $effect(() => { if (h) document.documentElement.style.setProperty('--topbar-h', h + 'px'); });
</script>

<header class="topbar" class:wide class:full bind:clientHeight={h}>
  <div class="row">
    {#if back}
      <button class="icon-btn" onclick={back} aria-label="Tilbake"><ArrowLeft size={22} aria-hidden="true" /></button>
    {/if}
    <div class="titles">
      <h1>{title}</h1>
      {#if subtitle}<p class="sub">{subtitle}</p>{/if}
    </div>
    <div class="acts">{@render actions?.()}</div>
  </div>
  {@render children?.()}
</header>

<style>
  .topbar {
    position: sticky; top: 0; z-index: 50;
    background: color-mix(in srgb, var(--bg) 92%, transparent);
    -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
    padding: calc(var(--s2) + env(safe-area-inset-top)) var(--s4) var(--s2);
    border-bottom: 1px solid var(--border);
  }
  .row { display: flex; align-items: center; gap: var(--s2); min-height: var(--tap); max-width: var(--content-w); margin: 0 auto; }
  .titles { flex: 1; min-width: 0; }
  h1 { font-family: var(--font-entry); font-size: var(--fs-xl); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sub { font-size: var(--fs-xs); color: var(--text-3); }
  .acts { display: flex; align-items: center; gap: var(--s1); margin-right: calc(-1 * var(--s2)); }
  .topbar :global(.below) { max-width: var(--content-w); margin: var(--s2) auto 0; }
  @media (min-width: 64rem) {
    .topbar { padding: var(--s4) var(--s6) var(--s3); }
    .wide .row, .wide :global(.below) { max-width: 76rem; }
    .full .row, .full :global(.below) { max-width: none; }
    h1 { font-size: var(--fs-xxl); }
  }
</style>
