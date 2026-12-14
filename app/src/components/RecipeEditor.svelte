<script>
  import { onMount } from 'svelte';
  import Sheet from './Sheet.svelte';
  import { app, useApi, loadRecipes } from '../lib/state.svelte.js';
  import { closeOverlay } from '../lib/router.svelte.js';
  import { RECIPE_CATEGORIES } from '../lib/config.js';
  import { toast } from '../lib/toast.svelte.js';
  import { compressImageToBlob, blobToBase64, friendlyError, vibrate } from '../lib/utils.js';

  let { id = null, scanFile = null } = $props();
  const existing = id ? app.recipes.find((r) => r.id === id) : null;
  let f = $state({
    title: existing?.title || '',
    category: existing?.category || 'Middag',
    prep_time: existing?.prep_time || '',
    servings: existing?.servings || '',
    source: existing?.source || '',
    ingredients: (existing?.ingredients || []).join('\n'),
    steps: (existing?.steps || []).join('\n'),
    notes: existing?.notes || ''
  });
  let scanning = $state(false);
  let saving = $state(false);
  let preview = $state(null);
  let imageBlob = null;

  onMount(() => { if (scanFile) scan(scanFile); return () => preview && URL.revokeObjectURL(preview); });

  async function scan(file) {
    scanning = true;
    try {
      imageBlob = await compressImageToBlob(file, 1600, 0.88);
      if (!imageBlob) throw new Error('Klarte ikke å lese bildet. Prøv et annet bilde.');
      preview = URL.createObjectURL(imageBlob);
      const rec = await useApi().scanRecipe(await blobToBase64(imageBlob));
      f.title = rec.title || '';
      f.category = RECIPE_CATEGORIES.includes(rec.category) ? rec.category : 'Middag';
      f.prep_time = rec.prep_time || '';
      f.servings = rec.servings || '';
      f.source = rec.source || '';
      f.ingredients = Array.isArray(rec.ingredients) ? rec.ingredients.join('\n') : '';
      f.steps = Array.isArray(rec.steps) ? rec.steps.join('\n') : '';
      f.notes = rec.notes || '';
      toast('Oppskriften er lest av. Sjekk teksten og trykk Lagre.');
    } catch (err) {
      toast('Skanningen feilet: ' + (err.message || 'ukjent feil') + ' Du kan skrive inn oppskriften selv.');
    } finally {
      scanning = false;
    }
  }

  async function save() {
    if (!f.title.trim()) { toast('Skriv inn navnet på oppskriften først'); document.getElementById('r-title')?.focus(); return; }
    saving = true;
    const api = useApi();
    try {
      let image_path = null;
      if (imageBlob) {
        image_path = `${app.family.id}/recipe_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;
        await api.uploadFile(image_path, imageBlob, 'image/jpeg');
      }
      const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
      const payload = {
        title: f.title.trim(), category: f.category,
        prep_time: f.prep_time.trim() || null, servings: f.servings.trim() || null, source: f.source.trim() || null,
        ingredients: lines(f.ingredients), steps: lines(f.steps), notes: f.notes.trim() || null
      };
      if (existing) {
        if (image_path) payload.image_path = image_path;
        await api.updateRecipe(existing.id, payload);
        toast('Oppskriften er oppdatert');
      } else {
        await api.insertRecipe({ ...payload, family_id: app.family.id, user_id: app.user.id, author_name: app.member.display_name, image_path });
        toast('Oppskriften er lagret i kokeboken');
      }
      vibrate();
      closeOverlay();
      await loadRecipes();
    } catch (err) {
      toast(friendlyError(err, 'Oppskriften'));
    } finally {
      saving = false;
    }
  }
</script>

<Sheet title={existing ? 'Rediger oppskrift' : scanFile ? 'Skannet oppskrift' : 'Ny oppskrift'} initialFocus={scanFile ? 'h2' : '#r-title'}>
  {#snippet actions()}
    <button class="btn btn-primary save-top" onclick={save} disabled={saving || scanning}>{#if saving}<span class="spinner" aria-hidden="true"></span>{/if}Lagre</button>
  {/snippet}

  {#if scanning}
    <div class="scanning" role="status"><span class="spinner" aria-hidden="true"></span> Leser oppskriften fra bildet. Dette tar vanligvis 5–15 sekunder…</div>
  {/if}
  {#if preview}
    <details class="pv" open={!scanning}>
      <summary>Vis bildet ved siden av teksten</summary>
      <img src={preview} alt="Bildet av oppskriften" />
    </details>
  {/if}

  <div class="form">
    <div class="field"><label for="r-title">Navn på retten</label><input id="r-title" class="input" bind:value={f.title} placeholder="F.eks. Verdens beste kanelsnurrer" /></div>
    <div class="two">
      <div class="field"><label for="r-cat">Kategori</label>
        <select id="r-cat" class="select" bind:value={f.category}>{#each RECIPE_CATEGORIES as c}<option>{c}</option>{/each}</select>
      </div>
      <div class="field"><label for="r-time">Tid</label><input id="r-time" class="input" bind:value={f.prep_time} placeholder="F.eks. 40 min" /></div>
    </div>
    <div class="two">
      <div class="field"><label for="r-serv">Porsjoner</label><input id="r-serv" class="input" bind:value={f.servings} placeholder="F.eks. 4 porsjoner" /></div>
      <div class="field"><label for="r-src">Kilde</label><input id="r-src" class="input" bind:value={f.source} placeholder="F.eks. Mormors kokebok" /></div>
    </div>
    <div class="field"><label for="r-ing">Ingredienser</label><textarea id="r-ing" class="textarea" rows="7" bind:value={f.ingredients} aria-describedby="r-ing-h"></textarea><span class="hint" id="r-ing-h">Én ingrediens per linje</span></div>
    <div class="field"><label for="r-steps">Fremgangsmåte</label><textarea id="r-steps" class="textarea" rows="7" bind:value={f.steps} aria-describedby="r-steps-h"></textarea><span class="hint" id="r-steps-h">Ett steg per linje</span></div>
    <div class="field"><label for="r-notes">Tips og notater</label><input id="r-notes" class="input" bind:value={f.notes} placeholder="F.eks. Stekes midt i ovnen" /></div>
  </div>
</Sheet>

<style>
  .save-top { min-height: 2.5rem; }
  .scanning { display: flex; align-items: center; gap: var(--s3); padding: var(--s3) var(--s4); background: var(--accent-soft); color: var(--on-accent-soft); border-radius: var(--radius-s); margin-bottom: var(--s3); font-weight: 600; }
  .pv { margin-bottom: var(--s3); }
  .pv summary { cursor: pointer; min-height: var(--tap); display: flex; align-items: center; font-weight: 600; color: var(--accent); }
  .pv img { border-radius: var(--radius-s); max-height: 22rem; margin: 0 auto; }
  .form { display: flex; flex-direction: column; gap: var(--s4); }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: var(--s3); }
  @media (max-width: 24rem) { .two { grid-template-columns: 1fr; } }
</style>
