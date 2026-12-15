<script>
  import { Play, Grid3x3, Grid2x2 } from '@lucide/svelte';
  import TopBar from '../components/TopBar.svelte';
  import { vp } from '../lib/viewport.svelte.js';
  import { app, visibleEntries } from '../lib/state.svelte.js';
  import { openOverlay } from '../lib/router.svelte.js';
  import { people, matchesPerson, entryPersons } from '../lib/people.svelte.js';
  const whoText = (e) => { const w = entryPersons(e).map((p) => p.name); return w.length ? w.join(' og ') : 'Hele familien'; };
  import { monthKey, monthLabel, formatDateShort, isVideo, plural } from '../lib/utils.js';

  let filter = $state('Alle');
  let cols = $state(Number(localStorage.getItem('pluridiary_album_cols')) || 3);
  let limit = $state(120);
  let sentinel = $state();

  const items = $derived.by(() => {
    const out = [];
    for (const e of visibleEntries()) {
      if (!matchesPerson(e, filter)) continue;
      (e.media || []).forEach((m) => { if (m.url) out.push({ url: m.url, type: m.type, entry: e }); });
    }
    return out;
  });
  const counts = $derived({ img: items.filter((x) => !isVideo(x)).length, vid: items.filter(isVideo).length });
  const groups = $derived.by(() => {
    const out = [];
    items.slice(0, limit).forEach((it, idx) => {
      const k = monthKey(it.entry.entry_date);
      if (!out.length || out[out.length - 1].key !== k) out.push({ key: k, label: monthLabel(it.entry.entry_date), items: [] });
      out[out.length - 1].items.push({ ...it, idx });
    });
    return out;
  });

  $effect(() => {
    if (!sentinel) return;
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting && limit < items.length) limit += 120; }, { rootMargin: '1200px' });
    io.observe(sentinel);
    return () => io.disconnect();
  });

  function setCols(n) { cols = n; try { localStorage.setItem('pluridiary_album_cols', String(n)); } catch (_) {} }
  const open = (idx) => openOverlay('viewer', { items, index: idx, showEntryLink: true });
</script>

<TopBar wide full title="Album" subtitle={app.entriesLoaded ? `${plural(counts.img, 'bilde', 'bilder')}${counts.vid ? ' · ' + plural(counts.vid, 'video', 'videoer') : ''}` : ''}>
  {#snippet actions()}
    <button class="icon-btn" onclick={() => setCols(cols === 3 ? 5 : cols === 5 ? 2 : 3)} aria-label="Endre størrelse på bildene, nå {cols} per rad">
      {#if cols >= 4}<Grid3x3 size={22} aria-hidden="true" />{:else}<Grid2x2 size={22} aria-hidden="true" />{/if}
    </button>
  {/snippet}
  <div class="below">
    <div class="chips scroll" role="group" aria-label="Vis bilder for">
      <button class="chip" aria-pressed={filter === 'Alle'} onclick={() => (filter = 'Alle')}>Alle</button>
      {#each people() as p (p.id)}<button class="chip" aria-pressed={filter === p.id} onclick={() => (filter = p.id)}>{p.name}</button>{/each}
    </div>
  </div>
</TopBar>

<div class="page wide" class:desk-full={vp.desktop}>
  {#if !app.entriesLoaded}
    <div class="grid" style="--cols:{cols}; --cell:{cols === 2 ? 22 : cols === 3 ? 14 : 9.5}rem" aria-busy="true" aria-label="Laster bilder">
      {#each Array(12) as _}<div class="cell skeleton"></div>{/each}
    </div>
  {:else if !items.length}
    <div class="empty"><h3>Ingen bilder ennå</h3><p>Bilder og video du legger til i minnene dukker opp her automatisk.</p></div>
  {:else}
    {#each groups as g (g.key)}
      <section aria-labelledby="am-{g.key}">
        <h2 class="month" id="am-{g.key}">{g.label}</h2>
        <ul class="grid" style="--cols:{cols}; --cell:{cols === 2 ? 22 : cols === 3 ? 14 : 9.5}rem">
          {#each g.items as it (it.idx)}
            <li>
              <button class="cell" onclick={() => open(it.idx)}
                      aria-label="{isVideo(it) ? 'Video' : 'Bilde'} fra {formatDateShort(it.entry.entry_date)}, {whoText(it.entry)}">
                {#if isVideo(it)}
                  <video src="{it.url}#t=0.1" muted playsinline preload="metadata" aria-hidden="true"></video>
                  <span class="vid" aria-hidden="true"><Play size={14} fill="currentColor" /></span>
                {:else}
                  <img src={it.url} alt="" loading="lazy" decoding="async" />
                {/if}
              </button>
            </li>
          {/each}
        </ul>
      </section>
    {/each}
    <div bind:this={sentinel} style="height:1px"></div>
  {/if}
</div>

<style>
  .month { position: sticky; top: var(--topbar-h, 7rem); z-index: 5; background: var(--bg); font-size: var(--fs-s); font-weight: 700; color: var(--text-2); padding: var(--s3) var(--s1) var(--s2); }
  .grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(var(--cols), 1fr); gap: 3px; }
  .cell { position: relative; display: block; width: 100%; aspect-ratio: 1; padding: 0; border: none; background: var(--surface-2); overflow: hidden; cursor: zoom-in; border-radius: 3px; }
  .cell img, .cell video { width: 100%; height: 100%; object-fit: cover; }
  .vid { position: absolute; right: 4px; bottom: 4px; background: rgba(0,0,0,.6); color: #fff; border-radius: 999px; width: 1.5rem; height: 1.5rem; display: flex; align-items: center; justify-content: center; }
  .cell:focus-visible { outline-offset: -3px; z-index: 1; }
  @media (min-width: 64rem) {
    .grid { grid-template-columns: repeat(auto-fill, minmax(var(--cell), 1fr)); gap: 6px; }
    .cell { border-radius: 6px; }
    .cell img { transition: transform 300ms ease; }
    .cell:hover img { transform: scale(1.04); }
    .month { top: var(--topbar-h, 7rem); font-size: var(--fs-m); padding-top: var(--s4); }
  }
</style>
