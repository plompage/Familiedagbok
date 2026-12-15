<script>
  // Legg til eller rediger en person i «Min familie» (bare admin).
  import { Check, Send, Archive, ArchiveRestore, Copy } from '@lucide/svelte';
  import Sheet from './Sheet.svelte';
  import { app, useApi, loadPersons } from '../lib/state.svelte.js';
  import { closeOverlay } from '../lib/router.svelte.js';
  import { COLORS, RELATIONS, ageAt } from '../lib/people.svelte.js';
  import { toast } from '../lib/toast.svelte.js';
  import { friendlyError } from '../lib/utils.js';
  import { inviteUrl, shareOrCopy } from '../lib/invite.js';

  let { id = null } = $props();
  const p = id ? app.persons.find((x) => x.id === id) : null;
  let name = $state(p?.name || '');
  let relation = $state(p?.relation || 'barn');
  let birth = $state(p?.birth_date ? p.birth_date.slice(0, 7) : '');
  let color = $state(p?.color || COLORS[(app.persons?.length || 0) % COLORS.length].key);
  let saving = $state(false);
  let link = $state('');

  const age = $derived(birth ? ageAt(birth + '-01') : '');

  async function save() {
    if (!name.trim()) { toast('Skriv inn et navn'); document.getElementById('pe-name')?.focus(); return; }
    saving = true;
    const row = { name: name.trim(), relation, color, birth_date: birth ? birth + '-01' : null, birth_precision: 'month' };
    try {
      if (p) await useApi().updatePerson(p.id, row);
      else await useApi().insertPerson({ ...row, family_id: app.family.id, sort_order: (app.persons?.length || 0) + 10 });
      await loadPersons();
      toast(p ? `${row.name} er oppdatert` : `${row.name} er lagt til i familien`);
      closeOverlay();
    } catch (err) { toast(friendlyError(err, 'Personen')); }
    finally { saving = false; }
  }

  async function invite() {
    try {
      const inv = await useApi().createInvitation(app.family.id, p.id);
      link = inviteUrl(inv.token);
      const r = await shareOrCopy(link, `Hei ${p.name}! Bli med i familiedagboken vår «${app.family.name}».`);
      if (r === 'copied') toast('Invitasjonslenken er kopiert');
    } catch (err) { toast(friendlyError(err, 'Invitasjonen')); }
  }
  async function copy() { await navigator.clipboard.writeText(link); toast('Lenken er kopiert'); }

  async function archive(v) {
    try {
      await useApi().updatePerson(p.id, { archived: v });
      await loadPersons();
      toast(v ? `${p.name} er skjult fra listene. Minnene beholdes.` : `${p.name} vises igjen`);
      closeOverlay();
    } catch (err) { toast(friendlyError(err)); }
  }
</script>

<Sheet title={p ? `Rediger ${p.name}` : 'Legg til person'} initialFocus="#pe-name">
  {#snippet actions()}
    <button class="btn btn-primary save" onclick={save} disabled={saving}>{#if saving}<span class="spinner" aria-hidden="true"></span>{/if}Lagre</button>
  {/snippet}

  <div class="form">
    <div class="field">
      <label for="pe-name">Navn</label>
      <input id="pe-name" class="input" bind:value={name} autocomplete="off" placeholder="F.eks. Liv eller Mormor" />
    </div>
    <div class="field">
      <label for="pe-rel">Hvem er det?</label>
      <select id="pe-rel" class="select" bind:value={relation}>
        {#each RELATIONS as r}<option value={r.key}>{r.label}</option>{/each}
      </select>
    </div>
    <div class="field">
      <label for="pe-birth">Født (måned og år)</label>
      <input id="pe-birth" type="month" class="input" bind:value={birth} aria-describedby="pe-birth-h" />
      <span class="hint" id="pe-birth-h">Valgfritt. Brukes til å vise alder på minnene{age ? ` (nå: ${age})` : ''}.</span>
    </div>
    <fieldset class="field colors">
      <legend class="label">Farge</legend>
      <div class="swatches">
        {#each COLORS as c}
          <label class="sw pc-{c.key}" title={c.label}>
            <input type="radio" name="pe-color" value={c.key} bind:group={color} />
            <span class="dotbig" aria-hidden="true">{#if color === c.key}<Check size={18} />{/if}</span>
            <span class="sr-only">{c.label}</span>
          </label>
        {/each}
      </div>
    </fieldset>
  </div>

  {#if p}
    <h3 class="section-title">Konto</h3>
    <div class="card box">
      {#if p.user_id}
        <p>{p.name} har en egen konto og er med i dagboken.</p>
      {:else}
        <p>{p.name} har ingen konto. Det er helt greit, for eksempel for barn. Vil {p.name} bruke appen selv, kan du sende en invitasjon.</p>
        <button class="btn btn-secondary" onclick={invite}><Send size={18} aria-hidden="true" /> Inviter {p.name}</button>
        {#if link}
          <div class="linkbox">
            <code>{link}</code>
            <button class="btn btn-ghost" onclick={copy}><Copy size={18} aria-hidden="true" /> Kopier</button>
          </div>
          <p class="hint">Lenken virker i 14 dager og kan brukes én gang.</p>
        {/if}
      {/if}
    </div>

    <div class="arch">
      {#if p.archived}
        <button class="btn btn-ghost" onclick={() => archive(false)}><ArchiveRestore size={18} aria-hidden="true" /> Vis {p.name} igjen</button>
      {:else if !p.user_id}
        <button class="btn btn-ghost" onclick={() => archive(true)}><Archive size={18} aria-hidden="true" /> Skjul fra listene</button>
      {/if}
    </div>
  {/if}
</Sheet>

<style>
  .save { min-height: 2.5rem; }
  .form { display: flex; flex-direction: column; gap: var(--s4); }
  .colors { border: none; padding: 0; margin: 0; }
  .swatches { display: flex; flex-wrap: wrap; gap: var(--s2); margin-top: var(--s2); }
  .sw { cursor: pointer; }
  .sw input { position: absolute; opacity: 0; pointer-events: none; }
  .dotbig { width: var(--tap); height: var(--tap); border-radius: 50%; background: var(--pc); color: var(--on-tag); display: flex; align-items: center; justify-content: center; border: 3px solid transparent; }
  .sw input:checked + .dotbig { border-color: var(--text); }
  .sw input:focus-visible + .dotbig { outline: 3px solid var(--focus); outline-offset: 2px; }
  .box { padding: var(--s4); display: flex; flex-direction: column; gap: var(--s3); align-items: flex-start; box-shadow: none; }
  .box p { color: var(--text-2); }
  .linkbox { display: flex; align-items: center; gap: var(--s2); width: 100%; background: var(--surface-2); border-radius: var(--radius-s); padding: var(--s1) var(--s1) var(--s1) var(--s3); }
  .linkbox code { flex: 1; min-width: 0; font-size: var(--fs-xs); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .arch { margin-top: var(--s4); }
</style>
