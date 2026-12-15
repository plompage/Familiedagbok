<script>
  // Lesevisning for kjøkkenet: stor tekst, avkrysning av ingredienser,
  // ett steg markert om gangen, og skjermen kan holdes våken.
  import { onMount } from 'svelte';
  import { Heart, Pencil, Trash2, Image, Clock, Utensils, BookOpen, Sun } from '@lucide/svelte';
  import { app, useApi, deleteWithUndo, loadRecipes } from '../lib/state.svelte.js';
  import { closeOverlay, openOverlay } from '../lib/router.svelte.js';
  import { toast } from '../lib/toast.svelte.js';
  import { friendlyError } from '../lib/utils.js';

  // embedded: vises direkte i siden (PC) i stedet for i et ark
  let { id, embedded = false, onremoved = null } = $props();
  const r = $derived(app.recipes.find((x) => x.id === id));
  let checked = $state({});
  let step = $state(0);
  // Ny oppskrift valgt: nullstill avkrysning og steg
  let lastId = id;
  $effect(() => { if (id !== lastId) { lastId = id; checked = {}; step = 0; } });
  let awake = $state(false);
  let lock = null;
  const canWake = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  async function toggleWake() {
    try {
      if (awake) { await lock?.release(); lock = null; awake = false; }
      else { lock = await navigator.wakeLock.request('screen'); awake = true; lock.addEventListener('release', () => (awake = false)); }
    } catch (_) { toast('Klarte ikke å holde skjermen på.'); }
  }
  onMount(() => () => lock?.release());

  async function fav() {
    const was = r.is_favorite; r.is_favorite = !was;
    try { await useApi().updateRecipe(r.id, { is_favorite: !was }); } catch (err) { r.is_favorite = was; toast(friendlyError(err)); }
  }
  async function edit() { const rid = r.id; if (!embedded) await closeOverlay(); openOverlay('recipe-edit', { id: rid }); }
  async function remove() {
    const target = r;
    if (!embedded) await closeOverlay();
    onremoved?.(target.id);
    deleteWithUndo({
      id: target.id, label: 'Oppskriften',
      perform: async () => {
        const api = useApi();
        await api.deleteRecipe(target.id);
        if (target.image_path) await api.removeFiles([target.image_path]).catch(() => {});
        await loadRecipes();
      }
    });
  }
</script>

{#if r}
<div class="detail" class:embedded>
  {#if embedded}
    <div class="dhead">
      <h2 class="dtitle" id="recipe-title" tabindex="-1">{r.title}</h2>
      <button class="icon-btn heart" class:on={r.is_favorite} aria-pressed={!!r.is_favorite} aria-label="Favoritt" onclick={fav}><Heart size={22} fill={r.is_favorite ? 'currentColor' : 'none'} aria-hidden="true" /></button>
    </div>
  {/if}

  <div class="badges">
    <span class="cat">{r.category || 'Middag'}</span>
    {#if r.prep_time}<span><Clock size={16} aria-hidden="true" /> {r.prep_time}</span>{/if}
    {#if r.servings}<span><Utensils size={16} aria-hidden="true" /> {r.servings}</span>{/if}
    {#if r.source}<span><BookOpen size={16} aria-hidden="true" /> {r.source}</span>{/if}
  </div>
  <p class="by">Lagt til av {r.author_name || 'familien'}</p>

  <div class="acts">
    {#if !embedded}
      <button class="btn btn-secondary heart" class:on={r.is_favorite} aria-pressed={!!r.is_favorite} onclick={fav}><Heart size={20} fill={r.is_favorite ? 'currentColor' : 'none'} aria-hidden="true" /> Favoritt</button>
    {/if}
    {#if r.image_url}
      <button class="btn btn-secondary" onclick={() => openOverlay('viewer', { items: [{ url: r.image_url, type: 'image/jpeg', entry: { entry_date: r.created_at, tag: 'Felles', author_name: r.author_name, text: r.title } }], index: 0 })}><Image size={20} aria-hidden="true" /> Original</button>
    {/if}
    <button class="btn btn-secondary" onclick={edit}><Pencil size={20} aria-hidden="true" /> Rediger</button>
    <button class="btn btn-ghost del" onclick={remove}><Trash2 size={20} aria-hidden="true" /> Slett</button>
  </div>

  {#if canWake}
    <label class="wake">
      <input type="checkbox" role="switch" checked={awake} onchange={toggleWake} />
      <Sun size={20} aria-hidden="true" /> <span>Hold skjermen på mens jeg lager mat</span>
    </label>
  {/if}

  <div class="cols">
  <div>
  <h3 class="h">Ingredienser</h3>
  {#if r.ingredients?.length}
    <ul class="ing">
      {#each r.ingredients as ing, i}
        <li><label><input type="checkbox" bind:checked={checked[i]} /><span class:done={checked[i]}>{ing}</span></label></li>
      {/each}
    </ul>
  {:else}<p class="hint">Ingen ingredienser registrert.</p>{/if}

  </div>
  <div>
  <h3 class="h">Fremgangsmåte</h3>
  {#if r.steps?.length}
    <ol class="steps">
      {#each r.steps as s, i}
        <li class:current={step === i}>
          <button onclick={() => (step = i)} aria-current={step === i ? 'step' : undefined}>
            <span class="num" aria-hidden="true">{i + 1}</span><span>{s}</span>
          </button>
        </li>
      {/each}
    </ol>
    <div class="stepnav">
      <button class="btn btn-secondary" disabled={step === 0} onclick={() => step--}>Forrige steg</button>
      <button class="btn btn-primary" disabled={step >= r.steps.length - 1} onclick={() => step++}>Neste steg</button>
    </div>
  {:else}<p class="hint">Ingen fremgangsmåte registrert.</p>{/if}

  </div>
  </div>

  {#if r.notes}<p class="notes"><strong>Tips:</strong> {r.notes}</p>{/if}


</div>
{/if}

<style>
  .badges { display: flex; flex-wrap: wrap; gap: var(--s2) var(--s3); align-items: center; font-size: var(--fs-s); color: var(--text-2); }
  .badges span { display: inline-flex; align-items: center; gap: 4px; }
  .cat { background: var(--accent-soft); color: var(--on-accent-soft); padding: 2px 12px; border-radius: 999px; font-weight: 600; }
  .by { font-size: var(--fs-xs); color: var(--text-3); margin-top: var(--s2); }
  .wake { display: flex; align-items: center; gap: var(--s3); min-height: var(--tap); margin: var(--s3) 0; padding: var(--s2) var(--s3); background: var(--surface-2); border-radius: var(--radius-s); cursor: pointer; font-size: var(--fs-s); }
  .wake input { width: 1.25rem; height: 1.25rem; accent-color: var(--accent); }
  .h { font-size: var(--fs-s); text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-3); margin: var(--s5) 0 var(--s2); }
  .ing { list-style: none; padding: 0; margin: 0; }
  .ing label { display: flex; align-items: flex-start; gap: var(--s3); min-height: var(--tap); padding: var(--s2) 0; border-bottom: 1px solid var(--border); font-size: 1.125rem; cursor: pointer; }
  .ing input { width: 1.375rem; height: 1.375rem; margin-top: 0.2rem; flex-shrink: 0; accent-color: var(--success); }
  .done { text-decoration: line-through; color: var(--text-3); }
  .steps { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--s2); }
  .steps button { display: flex; gap: var(--s3); align-items: flex-start; width: 100%; text-align: left; background: var(--surface); border: 1.5px solid var(--border); border-radius: var(--radius); padding: var(--s3); font-size: 1.125rem; line-height: 1.6; cursor: pointer; color: var(--text-2); }
  .current button { border-color: var(--accent); background: var(--accent-soft); color: var(--text); }
  .num { flex-shrink: 0; width: 2rem; height: 2rem; border-radius: 50%; background: var(--surface-3); color: var(--text); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: var(--fs-s); }
  .current .num { background: var(--accent); color: var(--accent-text); }
  .stepnav { display: flex; gap: var(--s2); margin-top: var(--s3); }
  .stepnav .btn { flex: 1; }
  .notes { margin-top: var(--s5); padding: var(--s3) var(--s4); background: var(--surface-2); border-radius: var(--radius-s); }
  .heart { color: var(--text-3); } .heart.on { color: var(--danger); }
  .del { color: var(--danger); margin-left: auto; }
  .acts { display: flex; flex-wrap: wrap; gap: var(--s2); margin-top: var(--s3); }
  .acts .btn { min-height: 2.75rem; }
  .dhead { display: flex; align-items: flex-start; gap: var(--s3); margin-bottom: var(--s3); }
  .dtitle { flex: 1; font-family: var(--font-entry); font-size: var(--fs-xxl); line-height: 1.2; outline: none; }
  .embedded { padding: var(--s5) var(--s6); container-type: inline-size; }
  .cols > div { min-width: 0; }
  @container (min-width: 46rem) {
    .cols { display: grid; grid-template-columns: minmax(16rem, 2fr) 3fr; gap: var(--s6); align-items: start; }
    .cols .h:first-child { margin-top: var(--s4); }
  }
</style>
