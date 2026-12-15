<script>
  // Sidemeny for PC: navigasjon, hovedknapp og profil samlet til venstre.
  import { BookOpen, Images, ChefHat, UserRound, Plus, Settings } from '@lucide/svelte';
  import { tab, navigate, openOverlay, route } from '../lib/router.svelte.js';
  import { app, visibleEntries, visibleRecipes } from '../lib/state.svelte.js';

  const items = [
    { id: 'dagbok', label: 'Dagbok', icon: BookOpen, count: () => visibleEntries().length },
    { id: 'album', label: 'Album', icon: Images, count: () => visibleEntries().reduce((s, e) => s + (e.media?.length || 0), 0) },
    { id: 'kokebok', label: 'Kokebok', icon: ChefHat, count: () => visibleRecipes().length },
    { id: 'meg', label: 'Meg', icon: UserRound, count: () => null }
  ];
  const isRecipes = $derived(tab() === 'kokebok');
  function primary() { openOverlay(isRecipes ? 'recipe-new' : 'composer'); }
</script>

<aside class="side" aria-label="Sidemeny">
  <div class="brand">
    <img src="icons/icon-192.png" alt="" />
    <div>
      <p class="app">PluriDiary</p>
      <p class="fam">{app.family?.name}</p>
    </div>
  </div>

  <button class="btn btn-primary new" onclick={primary}>
    <Plus size={20} aria-hidden="true" /> {isRecipes ? 'Ny oppskrift' : 'Nytt minne'}
  </button>

  <nav aria-label="Hovedmeny">
    <ul>
      {#each items as it (it.id)}
        {@const active = tab() === it.id}
        {@const n = it.count()}
        <li>
          <a href="#/{it.id}" class="item" class:active aria-current={active ? 'page' : undefined}
             onclick={(e) => { e.preventDefault(); navigate(it.id); }}>
            <it.icon size={20} strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
            <span class="label">{it.label}</span>
            {#if n != null && app.entriesLoaded}<span class="count">{n}</span>{/if}
          </a>
        </li>
      {/each}
    </ul>
  </nav>

  <div class="foot">
    <a href="#/meg/innstillinger" class="item small" class:active={route.path === 'meg/innstillinger'}
       onclick={(e) => { e.preventDefault(); navigate('meg/innstillinger'); }}>
      <Settings size={18} aria-hidden="true" /><span class="label">Innstillinger</span>
    </a>
    <div class="me">
      <span class="avatar" aria-hidden="true">{app.member?.display_name?.[0]?.toUpperCase() || '?'}</span>
      <div class="who"><p class="name">{app.member?.display_name}</p><p class="mail">{app.user?.email}</p></div>
    </div>
  </div>
</aside>

<style>
  .side {
    position: fixed; top: 0; bottom: 0; left: 0; width: var(--side-w); z-index: 100;
    display: flex; flex-direction: column; gap: var(--s4);
    padding: var(--s5) var(--s3) var(--s4);
    background: var(--surface); border-right: 1px solid var(--border);
    overflow-y: auto;
  }
  .brand { display: flex; align-items: center; gap: var(--s3); padding: 0 var(--s2); }
  .brand img { width: 2.5rem; height: 2.5rem; border-radius: 0.65rem; }
  .app { font-family: var(--font-entry); font-weight: 600; font-size: var(--fs-l); line-height: 1.2; }
  .fam { font-size: var(--fs-xs); color: var(--text-3); }
  .new { width: 100%; border-radius: var(--radius); min-height: 3rem; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
  .item {
    display: flex; align-items: center; gap: var(--s3); min-height: 2.75rem; padding: 0 var(--s3);
    border-radius: var(--radius-s); color: var(--text-2); text-decoration: none; font-weight: 500;
  }
  .item:hover { background: var(--surface-2); color: var(--text); }
  .item.active { background: var(--accent-soft); color: var(--on-accent-soft); font-weight: 700; }
  .label { flex: 1; }
  .count { font-size: var(--fs-xs); color: var(--text-3); font-variant-numeric: tabular-nums; }
  .active .count { color: inherit; }
  .foot { margin-top: auto; display: flex; flex-direction: column; gap: var(--s2); }
  .small { font-size: var(--fs-s); }
  .me { display: flex; align-items: center; gap: var(--s3); padding: var(--s3) var(--s2) 0; border-top: 1px solid var(--border); }
  .avatar { width: 2.25rem; height: 2.25rem; border-radius: 50%; background: var(--accent-soft); color: var(--on-accent-soft); display: flex; align-items: center; justify-content: center; font-weight: 700; flex-shrink: 0; }
  .who { min-width: 0; }
  .name { font-weight: 600; font-size: var(--fs-s); }
  .mail { font-size: var(--fs-xs); color: var(--text-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
