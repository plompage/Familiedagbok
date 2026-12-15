<script>
  // «Min familie»: personer (med eller uten konto), kontoer og roller, og hvordan nye blir med.
  import { onMount } from 'svelte';
  import { UserPlus, ChevronRight, Copy, Share, RefreshCw, Link, Trash2, ShieldCheck } from '@lucide/svelte';
  import TopBar from '../components/TopBar.svelte';
  import { app, useApi, loadMembers } from '../lib/state.svelte.js';
  import { navigate, openOverlay } from '../lib/router.svelte.js';
  import { people, personsEnabled, colorKey, relationLabel, ageAt, isAdmin } from '../lib/people.svelte.js';
  import { inviteUrl, shareOrCopy } from '../lib/invite.js';
  import { toast } from '../lib/toast.svelte.js';
  import { friendlyError, formatDateShort, plural } from '../lib/utils.js';

  let invitations = $state([]);
  const admin = $derived(isAdmin());
  const list = $derived(personsEnabled() ? people({ includeArchived: true }) : []);
  const active = $derived(list.filter((p) => !p.archived));
  const archived = $derived(list.filter((p) => p.archived));
  const invitedIds = $derived(new Set(invitations.map((i) => i.person_id).filter(Boolean)));

  async function loadInvites() {
    if (admin && personsEnabled()) invitations = await useApi().listInvitations(app.family.id);
  }
  onMount(() => { loadMembers(); loadInvites(); });

  function status(p) {
    if (p.user_id) return 'Har konto';
    if (invitedIds.has(p.id)) return 'Invitert';
    return 'Ingen konto';
  }
  function sub(p) {
    const age = ageAt(p.birth_date);
    return [relationLabel(p.relation), age, status(p)].filter(Boolean).join(' · ');
  }
  function openPerson(p) {
    if (admin) openOverlay('person', { id: p.id });
  }

  async function copyCode() {
    try { await navigator.clipboard.writeText(app.family.invite_code); toast(`Familiekoden ${app.family.invite_code} er kopiert`); }
    catch { toast(`Familiekoden er ${app.family.invite_code}`); }
  }
  async function shareCode() {
    const r = await shareOrCopy(location.origin + location.pathname, `Bli med i «${app.family.name}» i PluriDiary med familiekoden ${app.family.invite_code}.`);
    if (r === 'copied') toast('Lenken er kopiert. Husk å gi dem koden også.');
  }
  function newCode() {
    openOverlay('confirm', {
      title: 'Lage ny familiekode?',
      message: 'Den gamle koden slutter å virke med en gang. De som allerede er med, påvirkes ikke.',
      confirmLabel: 'Lag ny kode',
      onconfirm: async () => {
        try { app.family.invite_code = await useApi().newInviteCode(app.family.id); toast(`Ny familiekode: ${app.family.invite_code}`); }
        catch (err) { toast(friendlyError(err, 'Koden')); }
      }
    });
  }

  async function copyInvite(inv) {
    const r = await shareOrCopy(inviteUrl(inv.token), 'Bli med i familiedagboken vår.');
    if (r === 'copied') toast('Invitasjonslenken er kopiert');
  }
  async function revoke(inv) {
    try { await useApi().deleteInvitation(inv.id); await loadInvites(); toast('Invitasjonen er trukket tilbake'); }
    catch (err) { toast(friendlyError(err)); }
  }

  async function setRole(m, role) {
    try { await useApi().updateMember(m.id, { role }); await loadMembers(); toast(`${m.display_name} er nå ${role === 'admin' ? 'admin' : 'medlem'}`); }
    catch (err) { toast(friendlyError(err, 'Rollen')); await loadMembers(); }
  }
  function remove(m) {
    openOverlay('confirm', {
      title: `Fjerne ${m.display_name}?`,
      message: `${m.display_name} mister tilgangen til dagboken med en gang. Innleggene ${m.display_name} har skrevet, blir liggende.`,
      confirmLabel: 'Fjern fra familien',
      danger: true,
      onconfirm: async () => {
        try { await useApi().removeMember(m.id); await loadMembers(); toast(`${m.display_name} er fjernet`); }
        catch (err) { toast(friendlyError(err)); }
      }
    });
  }
  const personFor = (m) => app.persons?.find((p) => p.user_id === m.user_id);
  const adminCount = $derived(app.members.filter((m) => m.role === 'admin').length);
</script>

<TopBar wide title="Min familie" subtitle={app.family?.name} back={() => navigate('meg')} />

<div class="page fampage">
  {#if !personsEnabled()}
    <div class="card notice" role="note">
      <h2>Databasen må oppdateres først</h2>
      <p>«Min familie» trenger nye tabeller i Supabase. Kjør migreringen for fase 2 i SQL Editor, og last inn appen på nytt.</p>
    </div>
  {/if}

  <div class:cols={personsEnabled()} class:single={!personsEnabled()}>
    <div class="col">
      {#if personsEnabled()}
        <div class="head">
          <h2 class="section-title">Personer · {active.length}</h2>
          {#if admin}<button class="btn btn-secondary add" onclick={() => openOverlay('person')}><UserPlus size={18} aria-hidden="true" /> Legg til</button>{/if}
        </div>
        <p class="hint lead">Alle minnene kan merkes med hvem de gjelder. Personer trenger ikke egen konto.</p>
        <ul class="card list">
          {#each active as p (p.id)}
            <li>
              {#if admin}
                <button class="list-row" onclick={() => openPerson(p)}>
                  <span class="pavatar pc-{colorKey(p)}" aria-hidden="true">{p.name[0]?.toUpperCase()}</span>
                  <span class="grow">{p.name}<span class="sub">{sub(p)}</span></span>
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              {:else}
                <div class="list-row static">
                  <span class="pavatar pc-{colorKey(p)}" aria-hidden="true">{p.name[0]?.toUpperCase()}</span>
                  <span class="grow">{p.name}<span class="sub">{sub(p)}</span></span>
                </div>
              {/if}
            </li>
          {/each}
        </ul>
        {#if archived.length && admin}
          <details class="arch">
            <summary>Skjulte personer ({archived.length})</summary>
            <ul class="card list">
              {#each archived as p (p.id)}
                <li><button class="list-row" onclick={() => openPerson(p)}><span class="pavatar pc-{colorKey(p)}" aria-hidden="true">{p.name[0]}</span><span class="grow">{p.name}<span class="sub">Skjult</span></span></button></li>
              {/each}
            </ul>
          </details>
        {/if}
        {#if !admin}<p class="hint">Bare admin kan legge til og endre personer.</p>{/if}
      {/if}
    </div>

    <div class="col">
      <h2 class="section-title">Kontoer og roller</h2>
      <ul class="card list">
        {#each app.members as m (m.id)}
          {@const self = m.user_id === app.user?.id}
          {@const pp = personFor(m)}
          <li class="member">
            <span class="pavatar pc-{pp ? colorKey(pp) : 'felles'}" aria-hidden="true">{m.display_name[0]?.toUpperCase()}</span>
            <span class="grow">{m.display_name}{self ? ' (deg)' : ''}<span class="sub">Med siden {formatDateShort(m.joined_at || new Date().toISOString())}</span></span>
            {#if admin && !(self && adminCount <= 1)}
              <label class="sr-only" for="role-{m.id}">Rolle for {m.display_name}</label>
              <select id="role-{m.id}" class="select role" value={m.role} onchange={(e) => setRole(m, e.currentTarget.value)}>
                <option value="admin">Admin</option><option value="member">Medlem</option>
              </select>
            {:else}
              <span class="rolebadge">{#if m.role === 'admin'}<ShieldCheck size={14} aria-hidden="true" /> Admin{:else}Medlem{/if}</span>
            {/if}
            {#if admin && !self}
              <button class="icon-btn" onclick={() => remove(m)} aria-label="Fjern {m.display_name} fra familien"><Trash2 size={20} aria-hidden="true" /></button>
            {/if}
          </li>
        {/each}
      </ul>
      <p class="hint">Admin kan legge til personer, invitere, endre roller og fjerne medlemmer. Medlemmer kan skrive og redigere minner og oppskrifter.</p>

      <h2 class="section-title">Bli med i familien</h2>
      <div class="card box">
        <div class="coderow">
          <span class="grow">Familiekode<span class="sub">Den som har koden, kan bli med som medlem</span></span>
          <span class="code">{app.family?.invite_code}</span>
        </div>
        <div class="acts">
          <button class="btn btn-secondary" onclick={copyCode}><Copy size={18} aria-hidden="true" /> Kopier</button>
          <button class="btn btn-secondary" onclick={shareCode}><Share size={18} aria-hidden="true" /> Del</button>
          {#if admin && personsEnabled()}<button class="btn btn-ghost" onclick={newCode}><RefreshCw size={18} aria-hidden="true" /> Ny kode</button>{/if}
        </div>
      </div>

      {#if admin && invitations.length}
        <h2 class="section-title">Aktive invitasjoner</h2>
        <ul class="card list">
          {#each invitations as inv (inv.id)}
            {@const pp = inv.person_id ? app.persons?.find((p) => p.id === inv.person_id) : null}
            <li class="member">
              <Link size={20} aria-hidden="true" />
              <span class="grow">{pp ? pp.name : 'Ny person'}<span class="sub">Gyldig til {formatDateShort(inv.expires_at)}</span></span>
              <button class="icon-btn" onclick={() => copyInvite(inv)} aria-label="Del invitasjonen til {pp ? pp.name : 'ny person'}"><Share size={20} aria-hidden="true" /></button>
              <button class="icon-btn" onclick={() => revoke(inv)} aria-label="Trekk tilbake invitasjonen til {pp ? pp.name : 'ny person'}"><Trash2 size={20} aria-hidden="true" /></button>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </div>
</div>

<style>
  .notice { padding: var(--s4); margin-top: var(--s3); border-color: var(--accent); }
  .notice h2 { font-size: var(--fs-m); margin-bottom: var(--s1); }
  .notice p { color: var(--text-2); }
  .head { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--s2); }
  .head .section-title { margin-bottom: var(--s2); }
  .add { min-height: 2.5rem; margin-bottom: var(--s2); }
  .lead { margin: 0 var(--s1) var(--s2); }
  .list { padding: 0; }
  .static { cursor: default; }
  .static:hover { background: none; }
  .member { display: flex; align-items: center; gap: var(--s3); padding: var(--s2) var(--s2) var(--s2) var(--s4); border-bottom: 1px solid var(--border); min-height: 3.5rem; }
  .member:last-child { border-bottom: none; }
  .member .grow { flex: 1; min-width: 0; }
  .sub { display: block; font-size: var(--fs-xs); color: var(--text-3); }
  .role { width: auto; min-height: 2.5rem; padding: 0 var(--s2); }
  .rolebadge { display: inline-flex; align-items: center; gap: 4px; font-size: var(--fs-xs); font-weight: 700; color: var(--text-2); padding-right: var(--s2); }
  .box { padding: var(--s4); display: flex; flex-direction: column; gap: var(--s3); }
  .coderow { display: flex; align-items: center; gap: var(--s3); }
  .coderow .grow { flex: 1; font-weight: 600; }
  .code { font-family: ui-monospace, monospace; font-size: var(--fs-l); font-weight: 700; letter-spacing: 0.15em; }
  .acts { display: flex; gap: var(--s2); flex-wrap: wrap; }
  .arch { margin-top: var(--s3); }
  .arch summary { cursor: pointer; min-height: var(--tap); display: flex; align-items: center; font-weight: 600; color: var(--text-2); }
  .hint { margin: var(--s2) var(--s1) 0; }
  @media (min-width: 64rem) {
    .fampage { max-width: 76rem; padding: var(--s4) var(--s6) var(--s6); }
    .cols { display: grid; grid-template-columns: 1fr 1fr; gap: var(--s6); align-items: start; }
    .single { max-width: 40rem; }
  }
</style>
