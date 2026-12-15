<script>
  import { tick } from 'svelte';
  import { Search, X, Plus, ImagePlus } from '@lucide/svelte';
  import { vp } from '../lib/viewport.svelte.js';
  import TopBar from '../components/TopBar.svelte';
  import EntryCard from '../components/EntryCard.svelte';
  import Fab from '../components/Fab.svelte';
  import { app, visibleEntries } from '../lib/state.svelte.js';
  import { openOverlay } from '../lib/router.svelte.js';
  import { people, matchesPerson, colorKey, entryPersonIds } from '../lib/people.svelte.js';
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
    if (filter !== 'Alle') list = list.filter((e) => matchesPerson(e, filter));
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

  // PC: måneder å hoppe til, nylige bilder og antall per person
  const months = $derived.by(() => {
    const out = [];
    for (const e of filtered) {
      const k = monthKey(e.entry_date);
      if (!out.length || out[out.length - 1].key !== k) out.push({ key: k, label: monthLabel(e.entry_date), n: 0 });
      out[out.length - 1].n++;
    }
    return out;
  });
  const tagCounts = $derived.by(() => {
    const c = { Alle: 0 };
    for (const e of visibleEntries()) {
      c.Alle++;
      const ids = entryPersonIds(e);
      if (!ids.length) c.Felles = (c.Felles || 0) + 1;
      ids.forEach((id) => (c[id] = (c[id] || 0) + 1));
    }
    return c;
  });
  const recentMedia = $derived.by(() => {
    const out = [];
    for (const e of filtered) {
      for (const m of e.media || []) if (m.url && !m.type?.startsWith('video/')) out.push({ url: m.url, type: m.type, entry: e });
      if (out.length >= 9) break;
    }
    return out.slice(0, 9);
  });
  async function jump(key) {
    const idx = filtered.findIndex((e) => monthKey(e.entry_date) === key);
    if (idx < 0) return;
    if (idx >= limit) { limit = idx + PAGE; await tick(); }
    const el = document.getElementById('m-' + key);
    el?.scrollIntoView({ block: 'start' });
    el?.focus({ preventScroll: true });
  }
  const firstName = $derived((app.member?.display_name || '').split(' ')[0]);
</script>

{#if vp.desktop}
<TopBar title={app.family?.name || 'Dagbok'} subtitle={app.entriesLoaded ? plural(visibleEntries().length, 'minne', 'minner') : ''} wide />
{:else}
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
      <button class="chip" aria-pressed={filter === 'Felles'} onclick={() => setFilter('Felles')}><span class="pdot pc-felles" aria-hidden="true"></span>Hele familien</button>
      {#each people() as p (p.id)}
        <button class="chip" aria-pressed={filter === p.id} onclick={() => setFilter(p.id)}><span class="pdot pc-{colorKey(p)}" aria-hidden="true"></span>{p.name}</button>
      {/each}
    </div>
  </div>
</TopBar>
{/if}

<div class="page" class:desk={vp.desktop}>
 <div class:layout={vp.desktop}>
 <div class="feed">
  {#if vp.desktop}
    <div class="card prompt">
      <span class="pav" aria-hidden="true">{firstName[0]?.toUpperCase() || '?'}</span>
      <button class="ask" onclick={() => openOverlay('composer')}>Hva har skjedd i dag{firstName ? ', ' + firstName : ''}?</button>
      <button class="btn btn-secondary" onclick={() => openOverlay('composer')} aria-label="Nytt minne med bilder"><ImagePlus size={20} aria-hidden="true" /> Bilder</button>
    </div>
  {/if}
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
        <h2 class="month" id="m-{g.key}" tabindex="-1">{g.label}</h2>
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

 {#if vp.desktop}
  <aside class="rail" aria-label="Søk og oversikt">
    <div class="search rs">
      <Search size={20} aria-hidden="true" />
      <label for="diary-search-d" class="sr-only">Søk i minner, steder eller forfatter</label>
      <input id="diary-search-d" type="search" bind:value={query} placeholder="Søk i minner" />
      {#if query}<button class="icon-btn" onclick={() => (query = '')} aria-label="Tøm søket"><X size={18} aria-hidden="true" /></button>{/if}
    </div>

    <section class="card box" aria-labelledby="r-who">
      <h2 class="rh" id="r-who">Vis minner for</h2>
      <ul class="opts">
        {#each [{ id: 'Alle', label: 'Alle', c: null }, { id: 'Felles', label: 'Hele familien', c: 'felles' }, ...people().map((p) => ({ id: p.id, label: p.name, c: colorKey(p) }))] as t (t.id)}
          <li>
            <button class="opt" aria-pressed={filter === t.id} onclick={() => setFilter(t.id)}>
              {#if t.c}<span class="pdot pc-{t.c}" aria-hidden="true"></span>{/if}
              <span class="grow">{t.label}</span><span class="n">{tagCounts[t.id] || 0}</span>
            </button>
          </li>
        {/each}
      </ul>
    </section>

    {#if months.length}
      <section class="card box" aria-labelledby="r-months">
        <h2 class="rh" id="r-months">Gå til måned</h2>
        <ul class="opts months">
          {#each months as m (m.key)}
            <li><button class="opt" onclick={() => jump(m.key)}><span class="grow">{m.label}</span><span class="n">{m.n}</span></button></li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if recentMedia.length}
      <section class="card box" aria-labelledby="r-pics">
        <h2 class="rh" id="r-pics">Nylige bilder</h2>
        <ul class="pics">
          {#each recentMedia as m, i}
            <li><button onclick={() => openOverlay('viewer', { items: recentMedia, index: i, showEntryLink: true })} aria-label="Vis bilde {i + 1} av {recentMedia.length}"><img src={m.url} alt="" loading="lazy" /></button></li>
          {/each}
        </ul>
      </section>
    {/if}
  </aside>
 {/if}
 </div>
</div>

{#if !vp.desktop}<Fab label="Nytt minne" icon={Plus} onclick={() => openOverlay('composer')} />{/if}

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
  .month:focus { outline: none; }
  .month:focus-visible { outline: 3px solid var(--focus); }

  /* PC-oppsett */
  .layout { display: grid; grid-template-columns: minmax(0, 50rem) 19rem; gap: var(--s6); justify-content: space-between; align-items: start; }
  .layout .feed { min-width: 0; }
  .layout .month { top: calc(var(--topbar-h, 5rem)); }
  .prompt { display: flex; align-items: center; gap: var(--s3); padding: var(--s3) var(--s4); margin-bottom: var(--s2); }
  .pav { width: 2.5rem; height: 2.5rem; border-radius: 50%; background: var(--accent-soft); color: var(--on-accent-soft); display: flex; align-items: center; justify-content: center; font-weight: 700; flex-shrink: 0; }
  .ask { flex: 1; text-align: left; min-height: var(--tap); border: 1.5px solid var(--border); border-radius: 999px; background: var(--bg); color: var(--text-3); padding: 0 var(--s4); cursor: text; font-family: var(--font-entry); font-size: var(--fs-m); }
  .ask:hover { border-color: var(--border-strong); color: var(--text-2); }
  .rail { position: sticky; top: calc(var(--topbar-h, 5rem) + var(--s4)); display: flex; flex-direction: column; gap: var(--s3); max-height: calc(100dvh - var(--topbar-h, 5rem) - 2rem); overflow-y: auto; padding-bottom: var(--s2); }
  .rs { margin: 0; background: var(--surface); }
  .box { padding: var(--s3); box-shadow: none; }
  .rh { font-size: var(--fs-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-3); margin: 0 var(--s2) var(--s2); }
  .opts { list-style: none; margin: 0; padding: 0; }
  .opt { display: flex; align-items: center; gap: var(--s2); width: 100%; min-height: 2.5rem; padding: 0 var(--s2); border: none; border-radius: var(--radius-s); background: none; color: var(--text-2); cursor: pointer; font-size: var(--fs-s); text-align: left; }
  .opt:hover { background: var(--surface-2); color: var(--text); }
  .opt[aria-pressed='true'] { background: var(--accent-soft); color: var(--on-accent-soft); font-weight: 700; }
  .opt .grow { flex: 1; }
  .opt .n { font-size: var(--fs-xs); color: var(--text-3); font-variant-numeric: tabular-nums; }
  .opt[aria-pressed='true'] .n { color: inherit; }
  .months { max-height: 15rem; overflow-y: auto; }
  .pics { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
  .pics button { display: block; width: 100%; aspect-ratio: 1; padding: 0; border: none; border-radius: 6px; overflow: hidden; cursor: zoom-in; background: var(--surface-2); }
  .pics img { width: 100%; height: 100%; object-fit: cover; }
</style>
