<script>
  // Fullskjermsvisning av bilder og video. Sveip, piltaster OG synlige knapper,
  // slik at alt kan gjøres uten fingerbevegelser (WCAG 2.5.1).
  import { onMount, tick } from 'svelte';
  import { X, ChevronLeft, ChevronRight, Share, BookOpen } from '@lucide/svelte';
  import { lockScroll, unlockScroll } from '../lib/scrolllock.js';
  import { closeOverlay, navigate } from '../lib/router.svelte.js';
  import { formatDateShort, isVideo } from '../lib/utils.js';
  import { entryPersons } from '../lib/people.svelte.js';
  const whoText = (e) => { const w = entryPersons(e).map((p) => p.name); return w.length ? w.join(' og ') : 'Hele familien'; };

  let { items = [], index = 0, showEntryLink = false } = $props();
  let i = $state(index);
  const it = $derived(items[i]);
  let closeBtn, returnTo;
  let x0 = null, y0 = null;

  const canShare = typeof navigator !== 'undefined' && !!navigator.share;

  function go(d) { const n = i + d; if (n >= 0 && n < items.length) i = n; }
  function onKey(e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'Escape') { e.preventDefault(); closeOverlay(); }
  }
  function ts(e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }
  function te(e) {
    if (x0 === null || e.touches.length > 0) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.3) closeOverlay();
  }

  async function share() {
    try {
      const res = await fetch(it.url);
      const blob = await res.blob();
      const ext = isVideo(it) ? (blob.type.split('/')[1] || 'mp4') : 'jpg';
      const file = new File([blob], `pluridiary-${formatDateShort(it.entry.entry_date).replace(/\s/g, '-')}.${ext}`, { type: blob.type });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else await navigator.share({ url: it.url });
    } catch (_) {}
  }

  async function toEntry() {
    const id = it.entry.id;
    await closeOverlay();
    navigate('dagbok');
    await tick();
    setTimeout(() => {
      const el = document.getElementById('entry-' + id);
      if (!el) return;
      el.scrollIntoView({ block: 'start' });
      el.classList.add('flash');
      el.focus({ preventScroll: true });
      setTimeout(() => el.classList.remove('flash'), 1800);
    }, 80);
  }

  $effect(() => {
    // Forhåndslast nabobildene for rask bla
    [i - 1, i + 1].forEach((j) => { const n = items[j]; if (n && !isVideo(n)) { const im = new Image(); im.src = n.url; } });
  });

  onMount(() => {
    returnTo = document.activeElement;
    lockScroll();
    tick().then(() => closeBtn?.focus());
    return () => {
      unlockScroll();
      if (returnTo && document.contains(returnTo)) returnTo.focus({ preventScroll: true });
    };
  });
</script>

<div class="viewer sheet-panel" role="dialog" aria-modal="true" aria-label="Bildevisning" tabindex="-1" onkeydown={onKey}>
  <div class="top">
    <button class="vbtn" bind:this={closeBtn} onclick={() => closeOverlay()} aria-label="Lukk"><X size={24} aria-hidden="true" /></button>
    <span class="count" aria-live="polite">{i + 1} av {items.length}</span>
    {#if canShare}<button class="vbtn" onclick={share} aria-label="Del"><Share size={22} aria-hidden="true" /></button>{/if}
  </div>

  <div class="stage" ontouchstart={ts} ontouchend={te}>
    {#key i}
      {#if isVideo(it)}
        <!-- svelte-ignore a11y_media_has_caption -->
        <video src={it.url} controls autoplay playsinline></video>
      {:else}
        <img src={it.url} alt="Bilde fra {formatDateShort(it.entry.entry_date)}" />
      {/if}
    {/key}
  </div>

  <div class="bottom">
    <button class="vbtn nav" onclick={() => go(-1)} disabled={i === 0} aria-label="Forrige"><ChevronLeft size={28} aria-hidden="true" /></button>
    <div class="cap">
      <p class="meta">{formatDateShort(it.entry.entry_date)} · {whoText(it.entry)} · {it.entry.author_name || ''}</p>
      {#if it.entry.text}<p class="txt">{it.entry.text}</p>{/if}
      {#if showEntryLink}<button class="entrylink" onclick={toEntry}><BookOpen size={16} aria-hidden="true" /> Vis innlegget</button>{/if}
    </div>
    <button class="vbtn nav" onclick={() => go(1)} disabled={i === items.length - 1} aria-label="Neste"><ChevronRight size={28} aria-hidden="true" /></button>
  </div>
</div>

<style>
  .viewer { position: fixed; inset: 0; z-index: 400; background: #0d0b09; color: #fff; display: flex; flex-direction: column; outline: none; }
  .top { display: flex; align-items: center; justify-content: space-between; padding: calc(var(--s2) + env(safe-area-inset-top)) var(--s2) var(--s2); }
  .count { font-size: var(--fs-s); opacity: 0.85; }
  .vbtn { width: var(--tap); height: var(--tap); border-radius: 50%; border: none; background: rgba(255,255,255,.14); color: #fff; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }
  .vbtn:disabled { opacity: 0.3; cursor: default; }
  .vbtn:focus-visible { outline-color: #8ab4ff; }
  .stage { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 0 var(--s2); touch-action: pan-y pinch-zoom; }
  .stage img, .stage video { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 4px; }
  .bottom { display: flex; align-items: center; gap: var(--s2); padding: var(--s3) var(--s2) calc(var(--s3) + env(safe-area-inset-bottom)); }
  .cap { flex: 1; min-width: 0; text-align: center; }
  .meta { font-size: var(--fs-xs); opacity: 0.85; }
  .txt { font-family: var(--font-entry); font-size: var(--fs-s); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin: var(--s1) 0; }
  .entrylink { display: inline-flex; align-items: center; gap: var(--s1); background: rgba(255,255,255,.16); color: #fff; border: none; border-radius: 999px; min-height: 2.75rem; padding: 0 var(--s4); font-weight: 600; cursor: pointer; margin-top: var(--s1); }
</style>
