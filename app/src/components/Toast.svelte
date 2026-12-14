<script>
  import { toastState, toastAction, pauseToast, resumeToast, dismissToast } from '../lib/toast.svelte.js';
  import { X } from '@lucide/svelte';
</script>

<!-- Alltid i DOM-en, så skjermlesere får med seg nye meldinger -->
<div class="toast-region" role="status" aria-live="polite" aria-atomic="true">
  {#if toastState.current}
    {@const t = toastState.current}
    <div class="toast" onpointerenter={pauseToast} onpointerleave={resumeToast} onfocusin={pauseToast} onfocusout={resumeToast}>
      <span class="msg">{t.message}</span>
      {#if t.actionLabel}
        <button class="act" onclick={toastAction}>{t.actionLabel}</button>
      {/if}
      <button class="icon-btn close" onclick={dismissToast} aria-label="Lukk melding"><X size={18} aria-hidden="true" /></button>
    </div>
  {/if}
</div>

<style>
  .toast-region {
    position: fixed; left: 0; right: 0; z-index: 500; pointer-events: none;
    bottom: calc(var(--nav-h) + 5.25rem + env(safe-area-inset-bottom));
    display: flex; justify-content: center; padding: 0 var(--s3);
  }
  :global(body.sheet-open) .toast-region { bottom: auto; top: calc(4.5rem + env(safe-area-inset-top)); }
  @media (min-width: 52rem) { .toast-region { bottom: var(--s5); } }
  .toast {
    pointer-events: auto; display: flex; align-items: center; gap: var(--s2);
    max-width: 34rem; width: 100%; min-height: 3.25rem;
    background: var(--text); color: var(--bg); border-radius: var(--radius);
    padding: var(--s1) var(--s1) var(--s1) var(--s4); box-shadow: var(--shadow-l);
    animation: pop var(--motion) ease-out;
  }
  .msg { flex: 1; font-size: var(--fs-s); line-height: 1.4; padding: var(--s2) 0; }
  .act {
    background: none; border: none; color: var(--bg); font-weight: 700; font-size: var(--fs-s);
    min-height: var(--tap); padding: 0 var(--s3); cursor: pointer; text-decoration: underline; text-underline-offset: 3px;
  }
  .close { color: var(--bg); width: 2.75rem; height: 2.75rem; }
  .close:hover { background: transparent; opacity: 0.8; }
  @keyframes pop { from { transform: translateY(12px); opacity: 0; } to { transform: none; opacity: 1; } }
</style>
