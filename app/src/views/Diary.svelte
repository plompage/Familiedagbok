<script>
  import { Search, X, Plus } from '@lucide/svelte';
  import TopBar from '../components/TopBar.svelte';
  import EntryCard from '../components/EntryCard.svelte';
  import Fab from '../components/Fab.svelte';
  import { app, visibleEntries } from '../lib/state.svelte.js';
  import { openOverlay } from '../lib/router.svelte.js';
  import { TAGS } from '../lib/config.js';
  import { monthKey, monthLabel, debounce, plural } from '../lib/utils.js';

  const PAGE = 30;
  let filter = $state('Alle');
  let searchOpen = $state(false);
  let query = $state('');
  let q = $state('');
  let limit = $state(PAGE);
  let sentinel = $state();
  let searchInput = $state();

  const setQ = debounce((v) => { q = v.trim().toLowerCase(); limit = PAGE; }, 200);
  $effect(() => setQ(query));

  const filtered = $derived.by(() => {
    let list = visibleEntries();
    if (filter !== 'Alle') list = list.filter((e) => e.tag === filter);
    if (q) list = list.filter((e) =>
      (e.text || '').toLowerCase().includes(q) ||
      (e.author_name || '').toLowerCase().includes(q) ||
      (e.location?.name || '').toLowerCase().includes(q));
    return list;
  });
  const shown = $derived(filtered.slice(0, limit));
  const groups = $derived.by(() => {
    const out = [];
    for (const e of shown) {
      const k = monthKey(e.entry_date);
      if (!out.length || out[out.length - 1].key !== k) out.push({ key: k, label: monthLabel(e.entry_date), items: [] });
      out[out.length - 1].items.push(e);
    }
    return out;
  });

  // Last inn flere kort når man nærmer seg bunnen
  $effect(() => {
    if (!sentinel) return;
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting && limit < filtered.length) limit += PAGE; }, { rootMargin: '800px' });
    io.observe(sentinel);
    return () => io.disconnect();
  });

  function openSearch() { searchOpen = true; }
  $effect(() => { if (searchInput) searchInput.focus(); });
  function closeSearch() { searchOpen = false; query = ''; }
  function setFilter(f) { filter = f; limit = PAGE; }
</script>

<TopBar title={app.family?.name || 'Dagbok'} subtitle={app.entriesLoaded ? plural(visibleEntries().length, 'minne', 'minner') : ''}>
  {#snippet actions()}
    {#if !searchOpen}
      <button class="icon-btn" onclick={openSearch} aria-label="Søk i minner" aria-expanded="false"><Search size={22} aria-hidden="true" /></button>
    {/if}
  {/snippet}
  <div class="below">
    {#if searchOpen}
      <div class="search">
        <Search size={20} aria-hidden="true" />
        <label for="diary-search" class="sr-only">Søk i minner, steder eller forfatter</label>
        <input id="diary-search" type="search" bind:this={searchInput} bind:value={query} placeholder="Søk i tekst, sted eller forfatter" enterkeyhint="search"
               onkeydown={(e) => e.key === 'Escape' && closeSearch()} />
        <button class="icon-btn" onclick={closeSearch} aria-label="Lukk søk"><X size={20} aria-hidden="true" /></button>
      </div>
    {/if}
    <div class="chips scroll" role="group" aria-label="Vis minner for">
      <button class="chip" aria-pressed={filter === 'Alle'} onclick={() => setFilter('Alle')}>Alle</button>
      {#each TAGS as t}
        <button class="chip" aria-pressed={filter === t.id} onclick={() => setFilter(t.id)}><span class="dot td-{t.id.toLowerCase()}" aria-hidden="true"></span>{t.label}</button>
      {/each}
    </div>
  </div>
</TopBar>

<div class="page">
  <p class="sr-only" aria-live="polite">{app.entriesLoaded && (q || filter !== 'Alle') ? plural(filtered.length, 'treff', 'treff') : ''}</p>

  {#if !app.entriesLoaded}
    <div aria-busy="true" aria-label="Laster minner">
      {#each [0, 1, 2] as _}
        <div class="card sk"><div class="skeleton" style="width:40%;height:1rem"></div><div class="skeleton" style="height:4.5rem;margin-top:.75rem"></div></div>
      {/each}
    </div>
  {:else if !filtered.length}
    <div class="empty">
      {#if q || filter !== 'Alle'}
        <h3>Ingen treff</h3>
        <p>Prøv et annet søkeord, eller velg «Alle».</p>
      {:else}
        <h3>Her kommer familiens minner</h3>
        <p>Trykk på «Nytt minne» for å skrive det første.</p>
      {/if}
    </div>
  {:else}
    {#each groups as g (g.key)}
      <section aria-labelledby="m-{g.key}">
        <h2 class="month" id="m-{g.key}">{g.label}</h2>
        <div class="list-col">
          {#each g.items as e (e.id)}
            <div class:pending={e.pending}>
              <EntryCard entry={e} highlight={q} />
              {#if e.pending}<p class="saving"><span class="spinner" aria-hidden="true"></span> Lagrer…</p>{/if}
            </div>
          {/each}
        </div>
      </section>
    {/each}
    <div bind:this={sentinel} class="sentinel"></div>
    {#if limit < filtered.length}
      <button class="btn btn-secondary more" onclick={() => (limit += PAGE)}>Vis flere minner</button>
    {/if}
  {/if}
</div>

<Fab label="Nytt minne" icon={Plus} onclick={() => openOverlay('composer')} />

<style>
  .search { display: flex; align-items: center; gap: var(--s2); background: var(--surface); border: 1.5px solid var(--border); border-radius: 999px; padding-left: var(--s3); margin-bottom: var(--s2); color: var(--text-3); }
  .search:focus-within { border-color: var(--accent); }
  .search input { flex: 1; min-width: 0; border: none; background: transparent; outline: none; min-height: var(--tap); font-size: max(1rem, 16px); color: var(--text); }
  .dot { width: 0.625rem; height: 0.625rem; border-radius: 50%; display: inline-block; }
  .td-felles { background: var(--tag-felles); } .td-liv { background: var(--tag-liv); } .td-lara { background: var(--tag-lara); }
  .month {
    position: sticky; top: var(--topbar-h, 7.25rem); z-index: 5;
    font-size: var(--fs-s); font-weight: 700; color: var(--text-2); letter-spacing: 0.02em;
    padding: var(--s3) var(--s1) var(--s2); background: var(--bg);
  }
  .list-col { display: flex; flex-direction: column; gap: var(--s3); }
  .pending { opacity: 0.7; }
  .saving { display: flex; align-items: center; gap: var(--s2); font-size: var(--fs-xs); color: var(--text-3); padding: var(--s1) var(--s2); }
  .sk { padding: var(--s4); margin-bottom: var(--s3); }
  .sentinel { height: 1px; }
  .more { display: flex; margin: var(--s4) auto; }
</style>
