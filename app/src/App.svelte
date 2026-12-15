<script>
  import { onMount } from 'svelte';
  import { WifiOff } from '@lucide/svelte';
  import { app, initApp } from './lib/state.svelte.js';
  import { route, overlays } from './lib/router.svelte.js';
  import { applySettings } from './lib/settings.svelte.js';
  import Toast from './components/Toast.svelte';
  import BottomNav from './components/BottomNav.svelte';
  import Sidebar from './components/Sidebar.svelte';
  import { vp } from './lib/viewport.svelte.js';
  import InstallBanner from './components/InstallBanner.svelte';
  import Auth from './views/Auth.svelte';
  import Diary from './views/Diary.svelte';
  import Album from './views/Album.svelte';
  import Recipes from './views/Recipes.svelte';
  import Me from './views/Me.svelte';
  import Settings from './views/Settings.svelte';
  import PdfBook from './views/PdfBook.svelte';
  import ImportTools from './views/ImportTools.svelte';
  import Help from './views/Help.svelte';
  import Family from './views/Family.svelte';
  import PersonEditor from './components/PersonEditor.svelte';
  import Confirm from './components/Confirm.svelte';
  import Composer from './components/Composer.svelte';
  import EntryActions from './components/EntryActions.svelte';
  import HistorySheet from './components/HistorySheet.svelte';
  import Viewer from './components/Viewer.svelte';
  import RecipeReader from './components/RecipeReader.svelte';
  import RecipeEditor from './components/RecipeEditor.svelte';
  import RecipeNew from './components/RecipeNew.svelte';

  const OVERLAYS = {
    composer: Composer, 'entry-actions': EntryActions, history: HistorySheet, viewer: Viewer,
    recipe: RecipeReader, 'recipe-edit': RecipeEditor, 'recipe-new': RecipeNew, person: PersonEditor, confirm: Confirm
  };
  const PAGES = {
    dagbok: Diary, album: Album, kokebok: Recipes, meg: Me,
    'meg/innstillinger': Settings, 'meg/pdf': PdfBook, 'meg/import': ImportTools, 'meg/hjelp': Help, 'meg/familie': Family
  };
  const TITLES = { dagbok: 'Dagbok', album: 'Album', kokebok: 'Kokebok', meg: 'Meg', 'meg/innstillinger': 'Innstillinger', 'meg/pdf': 'PDF-minnebok', 'meg/import': 'Import', 'meg/hjelp': 'Hjelp', 'meg/familie': 'Min familie' };
  const Page = $derived(PAGES[route.path] || Diary);

  // Sidetittel og fokus ved sidebytte, så skjermlesere får med seg hvor man er
  let first = true;
  $effect(() => {
    const p = route.path;
    document.title = `${TITLES[p] || 'Dagbok'} – PluriDiary`;
    if (first) { first = false; return; }
    requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }));
  });

  onMount(() => {
    applySettings();
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applySettings);
    initApp();
  });
</script>

<a href="#main" class="skip-link" onclick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Hopp til innhold</a>

{#if app.demo}<div class="banner demo" role="note">Demo med eksempeldata. Ingenting lagres i den ekte dagboken.</div>{/if}
{#if !app.online}<div class="banner offline" role="status"><WifiOff size={16} aria-hidden="true" /> Uten nett. Du ser det som sist ble hentet.</div>{/if}

{#if app.phase === 'loading'}
  <div class="boot" aria-busy="true" aria-label="Starter PluriDiary"><img src="icons/icon-192.png" alt="" /></div>
{:else if app.phase === 'auth' || app.phase === 'setup'}
  <Auth />
{:else}
  <div class="shell" inert={overlays.length > 0 ? true : undefined} aria-hidden={overlays.length > 0 ? 'true' : undefined}>
    <main id="main" tabindex="-1">
      {#key route.path}<Page />{/key}
    </main>
    {#if vp.desktop}<Sidebar />{:else}<BottomNav />{/if}
  </div>
  {#each overlays as o (o.id)}
    {@const C = OVERLAYS[o.type]}
    {#if C}<C {...o.props} />{/if}
  {/each}
{/if}

<Toast />
<InstallBanner />

<style>
  main { outline: none; }
  .boot { min-height: 100dvh; display: flex; align-items: center; justify-content: center; }
  .boot img { width: 4.5rem; height: 4.5rem; border-radius: 1.1rem; animation: breathe 1.6s ease-in-out infinite; }
  @keyframes breathe { 50% { transform: scale(0.94); opacity: 0.7; } }
</style>
