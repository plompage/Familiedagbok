<script>
  // Forslag om å legge appen på hjemskjermen. Vises én gang, og aldri når appen allerede er installert.
  import { onMount } from 'svelte';
  import { Share } from '@lucide/svelte';
  import { app } from '../lib/state.svelte.js';
  import { toast } from '../lib/toast.svelte.js';

  const KEY = 'pluridiary_beta_install_dismissed';
  let mode = $state(null); // null | 'android' | 'ios' | 'ios-other'
  let prompt = null;

  onMount(() => {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    let dismissed = false;
    try { dismissed = localStorage.getItem(KEY) === '1'; } catch (_) {}
    if (standalone || dismissed) return;
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const onPrompt = (e) => { e.preventDefault(); prompt = e; mode = 'android'; };
    const onInstalled = () => { hide(true); toast('PluriDiary er lagt på hjemskjermen'); };
    addEventListener('beforeinstallprompt', onPrompt);
    addEventListener('appinstalled', onInstalled);
    let t;
    if (ios) t = setTimeout(() => (mode = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? 'ios-other' : 'ios'), 4000);
    return () => { clearTimeout(t); removeEventListener('beforeinstallprompt', onPrompt); removeEventListener('appinstalled', onInstalled); };
  });

  function hide(remember) {
    mode = null;
    if (remember) try { localStorage.setItem(KEY, '1'); } catch (_) {}
  }
  async function install() {
    if (!prompt) return;
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    prompt = null;
    hide(outcome === 'accepted');
  }
</script>

{#if mode && app.phase === 'app'}
  <aside class="ib card" aria-label="Legg PluriDiary på hjemskjermen">
    <img src="icons/icon-192.png" alt="" />
    <div class="txt">
      <strong>Legg PluriDiary på hjemskjermen</strong>
      {#if mode === 'android'}
        <span>Da åpnes den som en egen app, uten adresselinjen.</span>
      {:else}
        <span>Trykk på Del-knappen <Share size={16} aria-label="Del" /> {mode === 'ios' ? 'nederst i Safari' : ''} og velg «Legg til på Hjem-skjerm».</span>
      {/if}
      <div class="acts">
        {#if mode === 'android'}<button class="btn btn-primary" onclick={install}>Installer</button>{/if}
        <button class="btn btn-ghost" onclick={() => hide(true)}>{mode === 'android' ? 'Ikke nå' : 'Skjønner'}</button>
      </div>
    </div>
  </aside>
{/if}

<style>
  .ib {
    position: fixed; z-index: 95; left: var(--s3); right: var(--s3);
    bottom: calc(var(--nav-h) + 5.5rem + env(safe-area-inset-bottom));
    display: flex; gap: var(--s3); padding: var(--s3) var(--s4); box-shadow: var(--shadow-l); max-width: 30rem; margin: 0 auto;
  }
  img { width: 3rem; height: 3rem; border-radius: 0.75rem; flex-shrink: 0; }
  .txt { display: flex; flex-direction: column; gap: 2px; font-size: var(--fs-s); }
  .txt :global(svg) { display: inline; vertical-align: -3px; }
  .acts { display: flex; gap: var(--s2); margin-top: var(--s2); }
  .acts .btn { min-height: 2.75rem; }
  @media (min-width: 52rem) { .ib { bottom: 6rem; } }
</style>
