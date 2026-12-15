<script>
  import { Search, X, Plus, Heart, Clock, Utensils } from '@lucide/svelte';
  import TopBar from '../components/TopBar.svelte';
  import RecipeDetail from '../components/RecipeDetail.svelte';
  import { vp } from '../lib/viewport.svelte.js';
  import Fab from '../components/Fab.svelte';
  import { app, visibleRecipes, useApi, loadRecipes } from '../lib/state.svelte.js';
  import { openOverlay } from '../lib/router.svelte.js';
  import { RECIPE_CATEGORIES } from '../lib/config.js';
  import { debounce, plural, friendlyError, vibrate } from '../lib/utils.js';
  import { toast } from '../lib/toast.svelte.js';

  let filter = $state('Alle');
  let searchOpen = $state(false);
  let query = $state('');
  let q = $state('');
  let searchInput = $state();
  const setQ = debounce((v) => (q = v.trim().toLowerCase()), 200);
  $effect(() => setQ(query));

  const usedCats = $derived(RECIPE_CATEGORIES.filter((c) => app.recipes.some((r) => r.category === c)));
  const list = $derived.by(() => {
    let l = visibleRecipes();
    if (filter === 'Favoritter') l = l.filter((r) => r.is_favorite);
    else if (filter !== 'Alle') l = l.filter((r) => r.category === filter);
    if (q) l = l.filter((r) =>
      (r.title || '').toLowerCase().includes(q) || (r.source || '').toLowerCase().includes(q) ||
      (r.notes || '').toLowerCase().includes(q) || (r.ingredients || []).some((i) => i.toLowerCase().includes(q)));
    return l;
  });

  async function fav(r, e) {
    e.stopPropagation();
    const was = r.is_favorite;
    r.is_favorite = !was; // vises med en gang
    vibrate();
    try { await useApi().updateRecipe(r.id, { is_favorite: !was }); }
    catch (err) { r.is_favorite = was; toast(friendlyError(err, 'Favoritten')); }
  }
  // PC: valgt oppskrift vises til høyre
  let selected = $state(null);
  const current = $derived(list.find((r) => r.id === selected) ? selected : list[0]?.id || null);
  function pick(r) {
    if (vp.desktop) { selected = r.id; document.getElementById('recipe-title')?.focus({ preventScroll: true }); }
    else openOverlay('recipe', { id: r.id });
  }
  function removed(id) {
    const i = list.findIndex((r) => r.id === id);
    selected = list[i + 1]?.id || list[i - 1]?.id || null;
  }
  function openSearch() { searchOpen = true; }
  $effect(() => { if (searchInput) searchInput.focus(); });
  function closeSearch() { searchOpen = false; query = ''; }
</script>

<TopBar wide full title="Kokebok" subtitle={app.recipesLoaded ? plural(visibleRecipes().length, 'oppskrift', 'oppskrifter') : ''}>
  {#snippet actions()}
    {#if !searchOpen}<button class="icon-btn" onclick={openSearch} aria-label="Søk i oppskrifter"><Search size={22} aria-hidden="true" /></button>{/if}
  {/snippet}
  <div class="below">
    {#if searchOpen}
      <div class="search">
        <Search size={20} aria-hidden="true" />
        <label for="rec-search" class="sr-only">Søk på rett, ingrediens eller kilde</label>
        <input id="rec-search" type="search" bind:this={searchInput} bind:value={query} placeholder="Rett, ingrediens eller kilde" enterkeyhint="search" onkeydown={(e) => e.key === 'Escape' && closeSearch()} />
        <button class="icon-btn" onclick={closeSearch} aria-label="Lukk søk"><X size={20} aria-hidden="true" /></button>
      </div>
    {/if}
    <div class="chips scroll" role="group" aria-label="Vis oppskrifter">
      <button class="chip" aria-pressed={filter === 'Alle'} onclick={() => (filter = 'Alle')}>Alle</button>
      <button class="chip" aria-pressed={filter === 'Favoritter'} onclick={() => (filter = 'Favoritter')}><Heart size={14} aria-hidden="true" /> Favoritter</button>
      {#each usedCats as c}<button class="chip" aria-pressed={filter === c} onclick={() => (filter = c)}>{c}</button>{/each}
    </div>
  </div>
</TopBar>

<div class="page" class:split={vp.desktop}>
 <div class="master">
  <p class="sr-only" aria-live="polite">{q || filter !== 'Alle' ? plural(list.length, 'treff', 'treff') : ''}</p>
  {#if !app.recipesLoaded}
    {#each [0, 1, 2] as _}<div class="card sk"><div class="skeleton" style="width:60%;height:1.1rem"></div><div class="skeleton" style="width:40%;height:.9rem;margin-top:.6rem"></div></div>{/each}
  {:else if !list.length}
    <div class="empty">
      {#if q || filter !== 'Alle'}<h3>Ingen treff</h3><p>Prøv et annet søkeord, eller velg «Alle».</p>
      {:else}<h3>Ingen oppskrifter ennå</h3><p>Trykk på «Ny oppskrift» for å skanne et bilde eller skrive inn en.</p>{/if}
    </div>
  {:else}
    <ul class="recipes">
      {#each list as r (r.id)}
        <li class="card rec" class:sel={vp.desktop && current === r.id}>
          <button class="open" onclick={() => pick(r)} aria-current={vp.desktop && current === r.id ? 'true' : undefined}>
            <span class="title">{r.title}</span>
            <span class="meta">
              <span class="cat">{r.category || 'Middag'}</span>
              {#if r.prep_time}<span><Clock size={14} aria-hidden="true" /> {r.prep_time}</span>{/if}
              {#if r.servings}<span><Utensils size={14} aria-hidden="true" /> {r.servings}</span>{/if}
            </span>
            {#if r.source}<span class="src">{r.source}</span>{/if}
          </button>
          <button class="icon-btn heart" class:on={r.is_favorite} aria-pressed={!!r.is_favorite} aria-label="Favoritt: {r.title}" onclick={(e) => fav(r, e)}>
            <Heart size={22} fill={r.is_favorite ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        </li>
      {/each}
    </ul>
  {/if}
 </div>
 {#if vp.desktop}
  <section class="detail card" aria-label="Oppskrift">
    {#if current}
      {#key current}<RecipeDetail id={current} embedded onremoved={removed} />{/key}
    {:else if app.recipesLoaded}
      <div class="empty"><h3>Velg en oppskrift</h3><p>Den vises her.</p></div>
    {/if}
  </section>
 {/if}
</div>

{#if !vp.desktop}<Fab label="Ny oppskrift" icon={Plus} onclick={() => openOverlay('recipe-new')} />{/if}

<style>
  .search { display: flex; align-items: center; gap: var(--s2); background: var(--surface); border: 1.5px solid var(--border); border-radius: 999px; padding-left: var(--s3); margin-bottom: var(--s2); color: var(--text-3); }
  .search:focus-within { border-color: var(--accent); }
  .search input { flex: 1; min-width: 0; border: none; background: transparent; outline: none; min-height: var(--tap); font-size: max(1rem, 16px); color: var(--text); }
  .recipes { list-style: none; padding: 0; margin: var(--s3) 0 0; display: flex; flex-direction: column; gap: var(--s3); }
  .rec { display: flex; align-items: flex-start; }
  .open { flex: 1; min-width: 0; text-align: left; background: none; border: none; padding: var(--s4); cursor: pointer; display: flex; flex-direction: column; gap: var(--s1); border-radius: var(--radius); }
  .title { font-family: var(--font-entry); font-size: var(--fs-l); font-weight: 600; color: var(--text); }
  .meta { display: flex; flex-wrap: wrap; gap: var(--s2) var(--s3); font-size: var(--fs-xs); color: var(--text-2); align-items: center; }
  .meta span { display: inline-flex; align-items: center; gap: 4px; }
  .cat { background: var(--accent-soft); color: var(--on-accent-soft); padding: 1px 10px; border-radius: 999px; font-weight: 600; }
  .src { font-size: var(--fs-xs); color: var(--text-3); }
  .heart { margin: var(--s2); color: var(--text-3); }
  .heart.on { color: var(--danger); }
  .sk { padding: var(--s4); margin-top: var(--s3); }
  /* PC: liste til venstre, oppskrift til høyre */
  .split { max-width: none; display: grid; grid-template-columns: minmax(20rem, 26rem) minmax(0, 1fr); gap: var(--s5); align-items: start; padding: var(--s4) var(--s6) var(--s6); }
  .split .master { position: sticky; top: calc(var(--topbar-h, 7rem) + var(--s4)); max-height: calc(100dvh - var(--topbar-h, 7rem) - 2rem); overflow-y: auto; padding: 2px; }
  .split .recipes { margin-top: 0; gap: var(--s2); }
  .split .open { padding: var(--s3) var(--s4); }
  .split .title { font-size: var(--fs-m); }
  .rec.sel { border-color: var(--accent); box-shadow: 0 0 0 1.5px var(--accent); }
  .rec.sel { background: var(--accent-soft); }
  .detail { min-height: 60vh; min-width: 0; }
</style>
