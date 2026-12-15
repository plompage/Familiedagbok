<script>
  import { Ellipsis, MapPin, Pencil, Play } from '@lucide/svelte';
  import { formatDayMonth, formatTime, formatDate, isVideo, plural } from '../lib/utils.js';
  import { entryPersons, colorKey, ageAt } from '../lib/people.svelte.js';
  import { openOverlay } from '../lib/router.svelte.js';

  let { entry, highlight = '' } = $props();
  let expanded = $state(false);
  const long = $derived((entry.text || '').length > 320 || (entry.text || '').split('\n').length > 6);
  const media = $derived((entry.media || []).filter((m) => m.url));
  const shown = $derived(media.slice(0, 4));
  const history = $derived(Array.isArray(entry.edit_history) ? entry.edit_history : []);
  const author = $derived(entry.author_name || 'Ukjent');
  const dateFull = $derived(formatDate(entry.entry_date));
  const who = $derived(entryPersons(entry));

  function parts(text) {
    if (!highlight) return [{ t: text }];
    const q = highlight.toLowerCase();
    const out = []; let i = 0; const low = text.toLowerCase();
    while (true) {
      const j = low.indexOf(q, i);
      if (j < 0) { out.push({ t: text.slice(i) }); break; }
      if (j > i) out.push({ t: text.slice(i, j) });
      out.push({ t: text.slice(j, j + q.length), m: true });
      i = j + q.length;
    }
    return out;
  }

  function openMedia(i) {
    openOverlay('viewer', { items: media.map((m) => ({ url: m.url, type: m.type, entry })), index: i });
  }
  function more() {
    openOverlay('entry-actions', { entry });
  }
</script>

<article class="entry card" id="entry-{entry.id}" aria-labelledby="eh-{entry.id}" tabindex="-1">
  <header class="head">
    <span class="avatar a-{author.toLowerCase() === 'mia' ? 'mia' : author.toLowerCase() === 'erik' ? 'erik' : 'other'}" aria-hidden="true">{author[0]?.toUpperCase()}</span>
    <div class="who">
      <h3 id="eh-{entry.id}" class="author">{author}</h3>
      <span class="line2">
        <time datetime={entry.entry_date} title={dateFull}>{formatDayMonth(entry.entry_date)} · {formatTime(entry.entry_date)}</time>
        {#if who.length}
          {#each who as p (p.id)}
            {@const age = p.relation === 'barn' ? ageAt(p.birth_date, entry.entry_date) : ''}
            <span class="pbadge pc-{colorKey(p)}">{p.name}{#if age}<span class="age">· {age}</span>{/if}</span>
          {/each}
        {:else}
          <span class="pbadge pc-felles">Hele familien</span>
        {/if}
      </span>
    </div>
    <button class="icon-btn" onclick={more} aria-label="Valg for innlegget fra {dateFull}" aria-haspopup="dialog"><Ellipsis size={22} aria-hidden="true" /></button>
  </header>

  {#if entry.text}
    <div class="body" class:clamp={long && !expanded}>{#each parts(entry.text) as p}{#if p.m}<mark>{p.t}</mark>{:else}{p.t}{/if}{/each}</div>
    {#if long}
      <button class="link-btn more" onclick={() => (expanded = !expanded)} aria-expanded={expanded}>{expanded ? 'Vis mindre' : 'Les mer'}</button>
    {/if}
  {/if}

  {#if shown.length}
    <div class="media n{Math.min(shown.length, 4)}">
      {#each shown as m, i}
        <button class="thumb" onclick={() => openMedia(i)} aria-label="{isVideo(m) ? 'Spill av video' : 'Vis bilde'} {i + 1} av {media.length}">
          {#if isVideo(m)}
            <video src="{m.url}#t=0.1" muted playsinline preload="metadata" aria-hidden="true"></video>
            <span class="play" aria-hidden="true"><Play size={18} fill="currentColor" /></span>
          {:else}
            <img src={m.url} alt="" loading="lazy" decoding="async" />
          {/if}
          {#if i === 3 && media.length > 4}<span class="extra" aria-hidden="true">+{media.length - 4}</span>{/if}
        </button>
      {/each}
    </div>
  {/if}

  {#if entry.location?.name || history.length}
    <footer class="foot">
      {#if entry.location?.name || entry.location?.lat != null}
        {@const loc = entry.location}
        {#if loc.lat != null && loc.lon != null}
          <a class="loc" href="https://www.openstreetmap.org/?mlat={loc.lat}&mlon={loc.lon}#map=15/{loc.lat}/{loc.lon}" target="_blank" rel="noopener">
            <MapPin size={16} aria-hidden="true" /> {loc.name || `${loc.lat}, ${loc.lon}`}<span class="sr-only"> (åpner kart)</span>
          </a>
        {:else}
          <span class="loc"><MapPin size={16} aria-hidden="true" /> {loc.name}</span>
        {/if}
      {/if}
      {#if history.length}
        <button class="edited" onclick={() => openOverlay('history', { entry })}>
          <Pencil size={14} aria-hidden="true" /> Redigert {plural(history.length, 'gang', 'ganger')}
        </button>
      {/if}
    </footer>
  {/if}
</article>

<style>
  .entry { padding: var(--s4); scroll-margin-top: 5rem; }
  .entry:focus-visible { outline-offset: 3px; }
  :global(.entry.flash) { box-shadow: 0 0 0 3px var(--accent), var(--shadow); }
  .head { display: flex; align-items: flex-start; gap: var(--s3); margin: calc(-1 * var(--s1)) calc(-1 * var(--s2)) var(--s2) 0; }
  .avatar {
    width: 2.5rem; height: 2.5rem; border-radius: 50%; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: var(--fs-m);
  }
  .a-erik { background: var(--tag-felles-soft); color: var(--tag-felles); }
  .a-mia { background: var(--tag-lara-soft); color: var(--tag-lara); }
  .a-other { background: var(--surface-3); color: var(--text-2); }
  .who { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.3; }
  .author { font-size: var(--fs-m); font-weight: 700; }
  .line2 { display: flex; flex-wrap: wrap; align-items: center; gap: 2px var(--s2); }
  time { font-size: var(--fs-xs); color: var(--text-3); }
  .body {
    font-family: var(--font-entry); font-size: 1.0625rem; line-height: 1.7; white-space: pre-wrap; overflow-wrap: anywhere;
  }
  .body.clamp { display: -webkit-box; -webkit-line-clamp: 6; -webkit-box-orient: vertical; overflow: hidden; }
  mark { background: color-mix(in srgb, var(--accent) 28%, transparent); color: inherit; border-radius: 3px; padding: 0 1px; }
  .more { min-height: 2.75rem; padding: 0; }
  .media { display: grid; gap: 4px; margin-top: var(--s3); border-radius: var(--radius-s); overflow: hidden; }
  .media.n1 { grid-template-columns: 1fr; }
  .media.n2 { grid-template-columns: 1fr 1fr; }
  .media.n3 { grid-template-columns: 2fr 1fr; grid-template-rows: 1fr 1fr; }
  .media.n3 .thumb:first-child { grid-row: span 2; }
  .media.n4 { grid-template-columns: 1fr 1fr; }
  .thumb { position: relative; padding: 0; border: none; cursor: zoom-in; background: var(--surface-2); aspect-ratio: 1; overflow: hidden; }
  .n1 .thumb { aspect-ratio: 4 / 3; }
  .n3 .thumb:first-child { aspect-ratio: auto; }
  .thumb img, .thumb video { width: 100%; height: 100%; object-fit: cover; }
  .play { position: absolute; left: var(--s2); bottom: var(--s2); background: rgba(0,0,0,.6); color: #fff; border-radius: 999px; width: 2rem; height: 2rem; display: flex; align-items: center; justify-content: center; }
  .extra { position: absolute; inset: 0; background: rgba(0,0,0,.45); color: #fff; font-size: var(--fs-xl); font-weight: 700; display: flex; align-items: center; justify-content: center; }
  @media (min-width: 64rem) {
    .n1 .thumb { max-height: 30rem; aspect-ratio: auto; }
    .n1 .thumb img { max-height: 30rem; }
    .media.n2 { height: 20rem; }
    .media.n3, .media.n4 { height: 26rem; grid-template-rows: 1fr 1fr; }
    .n2 .thumb, .n3 .thumb, .n4 .thumb { aspect-ratio: auto; height: 100%; }
  }
  .foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--s2); margin-top: var(--s3); padding-top: var(--s2); border-top: 1px solid var(--border); }
  .loc { display: inline-flex; align-items: center; gap: var(--s1); font-size: var(--fs-xs); color: var(--text-2); text-decoration: none; min-height: 2.75rem; }
  a.loc:hover { text-decoration: underline; }
  .edited { display: inline-flex; align-items: center; gap: var(--s1); background: none; border: none; color: var(--text-3); font-size: var(--fs-xs); min-height: 2.75rem; cursor: pointer; padding: 0; }
  .edited:hover { color: var(--text); text-decoration: underline; }
  :global(:root[data-density='compact']) .entry { padding: var(--s3); }
  :global(:root[data-density='compact']) .body { line-height: 1.55; }
</style>
