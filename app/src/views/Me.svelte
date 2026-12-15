<script>
  import { Settings, FileText, Upload, Users, CircleHelp, LogOut, Copy, Share, ChevronRight, MessageSquare, History } from '@lucide/svelte';
  import TopBar from '../components/TopBar.svelte';
  import { app, signOut } from '../lib/state.svelte.js';
  import { navigate } from '../lib/router.svelte.js';
  import { toast } from '../lib/toast.svelte.js';

  const code = $derived(app.family?.invite_code || '');
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;

  async function copy() {
    try { await navigator.clipboard.writeText(code); toast(`Familiekoden ${code} er kopiert`); }
    catch { toast(`Familiekoden er ${code}`); }
  }
  function share() {
    navigator.share({ title: 'Bli med i familiedagboken vår', text: `Last ned PluriDiary og bli med i «${app.family.name}» med familiekoden ${code}.`, url: location.origin + location.pathname }).catch(() => {});
  }
  const oldApp = new URL('gammel/', location.origin + location.pathname).href;
</script>

<TopBar wide title="Meg" />

<div class="page mepage">
 <div class="col">
  <section class="card profile" aria-label="Profil">
    <span class="avatar" aria-hidden="true">{app.member?.display_name?.[0]?.toUpperCase() || '?'}</span>
    <div class="grow">
      <p class="name">{app.member?.display_name}</p>
      <p class="sub">{app.user?.email}</p>
      <p class="sub">{app.family?.name} · {app.member?.role === 'admin' ? 'Admin' : 'Medlem'}</p>
    </div>
  </section>

  <h2 class="section-title">Familie</h2>
  <div class="card">
    <div class="list-row static">
      <Users size={22} aria-hidden="true" />
      <span class="grow">Familiekode<span class="sub">Gi koden til den som skal bli med i dagboken</span></span>
      <span class="code">{code}</span>
    </div>
    <div class="codeacts">
      <button class="btn btn-secondary" onclick={copy}><Copy size={18} aria-hidden="true" /> Kopier</button>
      {#if canShare}<button class="btn btn-secondary" onclick={share}><Share size={18} aria-hidden="true" /> Send invitasjon</button>{/if}
    </div>
    <p class="hint soon">«Min familie» med personer, roller og deling kommer i neste versjon.</p>
  </div>

  </div>
 <div class="col">
  <h2 class="section-title first">Verktøy</h2>
  <ul class="card list">
    <li><button class="list-row" onclick={() => navigate('meg/pdf')}><FileText size={22} aria-hidden="true" /><span class="grow">Lag PDF-minnebok<span class="sub">Last ned en bok med minner og bilder</span></span><ChevronRight size={20} aria-hidden="true" /></button></li>
    <li><button class="list-row" onclick={() => navigate('meg/import')}><Upload size={22} aria-hidden="true" /><span class="grow">Import og stedsverktøy<span class="sub">Hent inn en sikkerhetskopi, eller rydd i stedsnavn</span></span><ChevronRight size={20} aria-hidden="true" /></button></li>
  </ul>

  <h2 class="section-title">App</h2>
  <ul class="card list">
    <li><button class="list-row" onclick={() => navigate('meg/innstillinger')}><Settings size={22} aria-hidden="true" /><span class="grow">Innstillinger<span class="sub">Tema, tekststørrelse, tilgjengelighet</span></span><ChevronRight size={20} aria-hidden="true" /></button></li>
    <li><button class="list-row" onclick={() => navigate('meg/hjelp')}><CircleHelp size={22} aria-hidden="true" /><span class="grow">Hjelp og tilbakemelding</span><ChevronRight size={20} aria-hidden="true" /></button></li>
    <li><a class="list-row" href={oldApp}><History size={22} aria-hidden="true" /><span class="grow">Åpne den gamle versjonen<span class="sub">Samme data, gammelt utseende</span></span><ChevronRight size={20} aria-hidden="true" /></a></li>
  </ul>

  <button class="btn btn-ghost logout" onclick={signOut}><LogOut size={20} aria-hidden="true" /> Logg ut</button>
  <p class="ver">PluriDiary 2.0</p>
 </div>
</div>

<style>
  .profile { display: flex; align-items: center; gap: var(--s4); padding: var(--s4); }
  .avatar { width: 3.5rem; height: 3.5rem; border-radius: 50%; background: var(--accent-soft); color: var(--on-accent-soft); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: var(--fs-xl); flex-shrink: 0; }
  .grow { flex: 1; min-width: 0; }
  .name { font-size: var(--fs-l); font-weight: 700; }
  .sub { font-size: var(--fs-xs); color: var(--text-3); overflow-wrap: anywhere; }
  .static { cursor: default; border-bottom: none; }
  .static:hover { background: none; }
  .code { font-family: ui-monospace, monospace; font-size: var(--fs-l); font-weight: 700; letter-spacing: 0.15em; }
  .codeacts { display: flex; gap: var(--s2); padding: 0 var(--s4) var(--s3); flex-wrap: wrap; }
  .codeacts .btn { flex: 1; }
  .soon { padding: 0 var(--s4) var(--s3); }
  .list { padding: 0; }
  .logout { margin: var(--s5) auto 0; display: flex; color: var(--danger); }
  @media (min-width: 64rem) {
    .mepage { max-width: 70rem; display: grid; grid-template-columns: 1fr 1fr; gap: var(--s6); align-items: start; padding: var(--s5) var(--s6); }
    .first { margin-top: 0; }
    .logout { margin-left: 0; }
    .ver { text-align: left; padding-left: var(--s4); }
  }
  .ver { text-align: center; font-size: var(--fs-xs); color: var(--text-3); margin-top: var(--s2); }
</style>
