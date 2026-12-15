<script>
  import { Download } from '@lucide/svelte';
  import TopBar from '../components/TopBar.svelte';
  import { visibleEntries } from '../lib/state.svelte.js';
  import { navigate } from '../lib/router.svelte.js';
  import { TAGS } from '../lib/config.js';
  import { toast } from '../lib/toast.svelte.js';
  import { plural, friendlyError } from '../lib/utils.js';

  const now = new Date();
  let from = $state(`${now.getFullYear()}-01-01`);
  let to = $state(now.toISOString().slice(0, 10));
  let tag = $state('Alle');
  let title = $state('Familiedagboken');
  let busy = $state(false);
  let progress = $state(0);

  const selection = $derived(visibleEntries().slice().reverse().filter((e) =>
    (tag === 'Alle' || e.tag === tag) &&
    (!from || e.entry_date >= from + 'T00:00:00') &&
    (!to || e.entry_date <= to + 'T23:59:59')));
  const imgCount = $derived(selection.reduce((s, e) => s + (e.media || []).filter((m) => m.type?.startsWith('image/')).length, 0));

  async function make() {
    if (!selection.length) { toast('Det finnes ingen minner i perioden du har valgt.'); return; }
    busy = true; progress = 0;
    try {
      const { buildPdf } = await import('../lib/pdf.js');
      await buildPdf({ entries: selection, title: title.trim() || 'Familiedagboken', from, to, onProgress: (p) => (progress = p) });
      toast('PDF-boken er lastet ned');
    } catch (err) {
      toast(friendlyError(err, 'PDF-boken'));
    } finally { busy = false; }
  }
</script>

<TopBar wide title="PDF-minnebok" back={() => navigate('meg')} />

<div class="page narrowdesk">
  <p class="intro">Lag en bok med minner og bilder fra en periode, til å skrive ut eller ta vare på.</p>
  <div class="card form">
    <div class="two">
      <div class="field"><label for="p-from">Fra</label><input id="p-from" type="date" class="input" bind:value={from} /></div>
      <div class="field"><label for="p-to">Til</label><input id="p-to" type="date" class="input" bind:value={to} /></div>
    </div>
    <div class="field">
      <label for="p-tag">Hvem skal boken handle om?</label>
      <select id="p-tag" class="select" bind:value={tag}>
        <option value="Alle">Alle minner</option>
        {#each TAGS as t}<option value={t.id}>{t.label}</option>{/each}
      </select>
    </div>
    <div class="field"><label for="p-title">Tittel på forsiden</label><input id="p-title" class="input" bind:value={title} /></div>
  </div>

  <p class="summary" aria-live="polite">Boken får {plural(selection.length, 'minne', 'minner')} og {plural(imgCount, 'bilde', 'bilder')}.</p>

  <button class="btn btn-primary btn-block" onclick={make} disabled={busy}>
    {#if busy}<span class="spinner" aria-hidden="true"></span> Lager boken … {progress} %{:else}<Download size={20} aria-hidden="true" /> Last ned PDF-bok{/if}
  </button>
  {#if busy}<p class="hint wait">Med mange bilder kan det ta et minutt. La appen være åpen.</p>{/if}
</div>

<style>
  .intro { color: var(--text-2); margin: var(--s4) var(--s1); }
  .form { padding: var(--s4); display: flex; flex-direction: column; gap: var(--s4); }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: var(--s3); }
  .summary { margin: var(--s4) var(--s1); font-weight: 600; }
  .wait { text-align: center; margin-top: var(--s2); }
</style>
