<script>
  import { app, useApi, enter, signOut } from '../lib/state.svelte.js';
  import { translateAuthError, friendlyError, capitalize } from '../lib/utils.js';
  import { pendingInvite, clearInvite } from '../lib/invite.js';
  const invite = pendingInvite();

  let mode = $state('login'); // login | register
  let email = $state('');
  let password = $state('');
  let name = $state('');
  let busy = $state(false);
  let msg = $state({ text: '', type: '' });

  // Familieoppsett
  let displayName = $state(capitalize(app.user?.user_metadata?.display_name || app.user?.email?.split('@')[0] || ''));
  let familyName = $state('Vår familie');
  let code = $state('');

  const say = (text, type = 'error') => (msg = { text, type });

  async function submit(e) {
    e.preventDefault();
    say('');
    busy = true;
    try {
      const api = useApi();
      if (mode === 'register') {
        if (!name.trim()) throw new Error('Skriv inn fornavnet ditt.');
        const { needsConfirm } = await api.signUp(email.trim(), password, name.trim());
        if (needsConfirm) say('Kontoen er opprettet. Sjekk e-posten din og trykk på lenken for å bekrefte.', 'success');
      } else {
        await api.signIn(email.trim(), password);
      }
    } catch (err) {
      say(translateAuthError(err.message));
    } finally {
      busy = false;
    }
  }

  async function forgot() {
    if (!email.trim()) { say('Skriv inn e-postadressen din først, og trykk så på «Glemt passord?» igjen.'); return; }
    try { await useApi().resetPassword(email.trim()); say(`Vi har sendt en lenke for nytt passord til ${email.trim()}.`, 'success'); }
    catch (err) { say(translateAuthError(err.message)); }
  }

  async function magic() {
    if (!email.trim()) { say('Skriv inn e-postadressen din først.'); return; }
    busy = true;
    try { await useApi().sendMagicLink(email.trim()); say(`Sjekk e-posten din. Vi har sendt en innloggingslenke til ${email.trim()}.`, 'success'); }
    catch (err) { say(translateAuthError(err.message)); }
    finally { busy = false; }
  }

  async function create() {
    say('');
    if (!displayName.trim()) return say('Skriv inn navnet ditt.');
    busy = true;
    try { await enter(await useApi().createFamily(app.user, displayName.trim(), familyName.trim() || 'Vår familie')); }
    catch (err) { say(friendlyError(err, 'Familien')); }
    finally { busy = false; }
  }
  async function acceptInvite() {
    say('');
    if (!displayName.trim()) return say('Skriv inn navnet ditt.');
    busy = true;
    try { const r = await useApi().acceptInvitation(invite, displayName.trim()); clearInvite(); await enter(r); }
    catch (err) { say(err.message || friendlyError(err)); }
    finally { busy = false; }
  }
  function skipInvite() { clearInvite(); location.reload(); }
  async function join() {
    say('');
    if (!displayName.trim()) return say('Skriv inn navnet ditt.');
    if (code.trim().length < 4) return say('Skriv inn familiekoden du har fått.');
    busy = true;
    try { await enter(await useApi().joinFamily(app.user, displayName.trim(), code.trim().toUpperCase())); }
    catch (err) { say(err.message); }
    finally { busy = false; }
  }
</script>

<main class="auth" id="main">
  <div class="card box">
    <img src="icons/icon-192.png" alt="" class="logo" />
    <h1>PluriDiary</h1>
    <p class="lead">Familiens felles dagbok, album og oppskrifter</p>

    {#if invite}
      <p class="invited" role="note">Du er invitert til en familiedagbok. {app.phase === 'auth' ? 'Logg inn eller lag en konto for å bli med.' : ''}</p>
    {/if}
    {#if app.phase === 'auth'}
      <div class="seg" role="group" aria-label="Velg">
        <button type="button" aria-pressed={mode === 'login'} onclick={() => { mode = 'login'; say(''); }}>Logg inn</button>
        <button type="button" aria-pressed={mode === 'register'} onclick={() => { mode = 'register'; say(''); }}>Ny konto</button>
      </div>

      <form onsubmit={submit} class="form">
        {#if mode === 'register'}
          <div class="field">
            <label for="a-name">Fornavn</label>
            <input id="a-name" class="input" bind:value={name} autocomplete="given-name" placeholder="F.eks. Erik eller Mia" />
          </div>
        {/if}
        <div class="field">
          <label for="a-email">E-post</label>
          <input id="a-email" class="input" type="email" bind:value={email} required autocomplete="email" inputmode="email" />
        </div>
        <div class="field">
          <label for="a-pw">Passord</label>
          <input id="a-pw" class="input" type="password" bind:value={password} required minlength="6"
                 autocomplete={mode === 'login' ? 'current-password' : 'new-password'} aria-describedby="pw-hint" />
          <span class="hint" id="pw-hint">{mode === 'register' ? 'Minst 6 tegn. Du kan lime inn fra passordhåndtereren din.' : ''}</span>
        </div>
        <button class="btn btn-primary btn-block" disabled={busy}>
          {#if busy}<span class="spinner" aria-hidden="true"></span>{/if}
          {mode === 'login' ? 'Logg inn' : 'Opprett konto'}
        </button>
        {#if mode === 'login'}
          <div class="alt">
            <button type="button" class="link-btn" onclick={forgot}>Glemt passord?</button>
            <button type="button" class="link-btn" onclick={magic}>Send meg en innloggingslenke</button>
          </div>
        {/if}
      </form>
    {:else if invite}
      <h2 class="h2">Bli med i familien</h2>
      <div class="form">
        <div class="field">
          <label for="i-name">Navnet ditt, slik familien ser det</label>
          <input id="i-name" class="input" bind:value={displayName} />
        </div>
        <button class="btn btn-primary btn-block" onclick={acceptInvite} disabled={busy}>{#if busy}<span class="spinner" aria-hidden="true"></span>{/if}Bli med</button>
        <button class="link-btn" onclick={skipInvite}>Jeg vil heller lage min egen familie</button>
        <button class="link-btn" onclick={signOut}>Logg ut</button>
      </div>
    {:else}
      <h2 class="h2">Sett opp familiedagboken</h2>
      <div class="form">
        <div class="field">
          <label for="s-name">Navnet ditt, slik familien ser det</label>
          <input id="s-name" class="input" bind:value={displayName} />
        </div>
        <div class="field">
          <label for="s-fam">Navn på familien</label>
          <input id="s-fam" class="input" bind:value={familyName} />
        </div>
        <button class="btn btn-primary btn-block" onclick={create} disabled={busy}>Opprett familiedagbok</button>
        <p class="or">eller bli med i en familie som finnes</p>
        <div class="field">
          <label for="s-code">Familiekode</label>
          <input id="s-code" class="input code" bind:value={code} maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="F.eks. A1B2C3" />
        </div>
        <button class="btn btn-secondary btn-block" onclick={join} disabled={busy}>Bli med</button>
        <button class="link-btn" onclick={signOut}>Logg ut</button>
      </div>
    {/if}

    <p class="msg {msg.type}" role={msg.type === 'error' ? 'alert' : 'status'}>{msg.text}</p>
  </div>
</main>

<style>
  .auth { min-height: 100dvh; display: flex; align-items: center; justify-content: center; padding: calc(var(--s4) + env(safe-area-inset-top)) var(--s4) calc(var(--s4) + env(safe-area-inset-bottom)); }
  .box { width: 100%; max-width: 26rem; padding: var(--s6) var(--s5); text-align: center; }
  .logo { width: 4rem; height: 4rem; border-radius: 1rem; margin: 0 auto var(--s3); }
  h1 { font-family: var(--font-entry); font-size: var(--fs-xxl); }
  .lead { color: var(--text-2); margin: var(--s1) 0 var(--s5); }
  .h2 { font-size: var(--fs-l); margin-bottom: var(--s4); }
  .seg { display: grid; grid-template-columns: 1fr 1fr; background: var(--surface-2); border-radius: 999px; padding: 4px; margin-bottom: var(--s4); }
  .seg button { min-height: 2.75rem; border: none; background: transparent; border-radius: 999px; font-weight: 600; color: var(--text-2); cursor: pointer; }
  .seg button[aria-pressed='true'] { background: var(--surface); color: var(--text); box-shadow: var(--shadow); }
  .form { display: flex; flex-direction: column; gap: var(--s3); text-align: left; }
  .alt { display: flex; flex-direction: column; align-items: center; }
  .or { text-align: center; color: var(--text-3); font-size: var(--fs-s); margin-top: var(--s2); }
  .code { text-transform: uppercase; letter-spacing: 0.2em; font-family: ui-monospace, monospace; }
  .invited { background: var(--accent-soft); color: var(--on-accent-soft); border-radius: var(--radius-s); padding: var(--s3); margin-bottom: var(--s4); font-weight: 600; font-size: var(--fs-s); }
  .msg { margin-top: var(--s3); font-size: var(--fs-s); }
  .msg:empty { display: none; }
  .msg.error { color: var(--danger); }
  .msg.success { color: var(--success); }
</style>
