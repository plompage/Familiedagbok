<script>
  // Ark som legger seg over appen. Fullskjerm på mobil, sentrert dialog på store skjermer.
  // Fokus flyttes inn ved åpning, holdes inne med Tab, og føres tilbake ved lukking.
  import { onMount, tick } from 'svelte';
  import { X, ArrowLeft } from '@lucide/svelte';
  import { lockScroll, unlockScroll } from '../lib/scrolllock.js';
  import { closeOverlay } from '../lib/router.svelte.js';

  let { title, size = 'full', back = false, initialFocus = null, children, footer, actions, onclose = null } = $props();
  let panel;
  let returnTo = null;
  const titleId = 'sheet-' + Math.random().toString(36).slice(2, 8);

  function close() { onclose ? onclose() : closeOverlay(); }

  function focusables() {
    return Array.from(panel.querySelectorAll('button, [href], input, select, textarea, video[controls], [tabindex]:not([tabindex="-1"])'))
      .filter((el) => !el.disabled && el.offsetParent !== null);
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = focusables();
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  onMount(() => {
    returnTo = document.activeElement;
    lockScroll();
    tick().then(() => {
      const target = (initialFocus && panel.querySelector(initialFocus)) || panel.querySelector('[data-autofocus]') || panel.querySelector('h2');
      target?.focus({ preventScroll: true });
    });
    return () => {
      unlockScroll();
      if (returnTo && document.contains(returnTo)) returnTo.focus({ preventScroll: true });
    };
  });
</script>

<div class="sheet-root size-{size}" role="presentation" onkeydown={onKey}>
  <button class="sheet-backdrop" tabindex="-1" aria-hidden="true" onclick={close}></button>
  <div class="sheet-panel" role="dialog" aria-modal="true" aria-labelledby={titleId} bind:this={panel}>
    <header class="sheet-head">
      <button class="icon-btn" onclick={close} aria-label={back ? 'Tilbake' : 'Lukk'}>
        {#if back}<ArrowLeft size={22} aria-hidden="true" />{:else}<X size={22} aria-hidden="true" />{/if}
      </button>
      <h2 id={titleId} tabindex="-1">{title}</h2>
      <div class="sheet-actions">{@render actions?.()}</div>
    </header>
    <div class="sheet-body">{@render children?.()}</div>
    {#if footer}<footer class="sheet-foot">{@render footer()}</footer>{/if}
  </div>
</div>

<style>
  .sheet-root { position: fixed; inset: 0; z-index: 300; display: flex; align-items: flex-end; justify-content: center; }
  .sheet-backdrop { position: absolute; inset: 0; background: var(--overlay); border: none; padding: 0; animation: fade var(--motion) ease-out; }
  .sheet-panel {
    position: relative; width: 100%; max-width: 40rem; background: var(--bg);
    display: flex; flex-direction: column; max-height: 100dvh;
    border-radius: var(--radius-l) var(--radius-l) 0 0; box-shadow: var(--shadow-l);
    animation: rise calc(var(--motion) * 1.4) cubic-bezier(.2,.8,.2,1);
  }
  .size-full .sheet-panel { height: 100dvh; border-radius: 0; }
  .size-auto .sheet-panel { max-height: 85dvh; padding-bottom: env(safe-area-inset-bottom); }
  .sheet-head {
    display: flex; align-items: center; gap: var(--s2);
    padding: calc(var(--s2) + env(safe-area-inset-top)) var(--s2) var(--s2);
    border-bottom: 1px solid var(--border); background: var(--bg); flex-shrink: 0;
  }
  .size-auto .sheet-head { padding-top: var(--s2); border-radius: var(--radius-l) var(--radius-l) 0 0; }
  .sheet-head h2 { flex: 1; font-size: var(--fs-l); font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; outline: none; }
  .sheet-actions { display: flex; gap: var(--s1); align-items: center; padding-right: var(--s1); }
  .sheet-body { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: var(--s4); -webkit-overflow-scrolling: touch; }
  .sheet-foot {
    flex-shrink: 0; border-top: 1px solid var(--border); background: var(--surface);
    padding: var(--s3) var(--s4) calc(var(--s3) + env(safe-area-inset-bottom));
    display: flex; gap: var(--s2); align-items: center; flex-wrap: wrap;
  }
  @media (min-width: 52rem) {
    .sheet-root { align-items: center; }
    .size-full .sheet-panel { height: auto; max-height: 90dvh; border-radius: var(--radius-l); }
    .sheet-panel { border-radius: var(--radius-l); }
    .sheet-head { padding-top: var(--s2); border-radius: var(--radius-l) var(--radius-l) 0 0; }
    .sheet-foot { border-radius: 0 0 var(--radius-l) var(--radius-l); padding-bottom: var(--s3); }
  }
  @keyframes rise { from { transform: translateY(24px); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
</style>
