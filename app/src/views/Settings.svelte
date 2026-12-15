<script>
  import TopBar from '../components/TopBar.svelte';
  import { settings, saveSettings, resetSettings } from '../lib/settings.svelte.js';
  import { navigate } from '../lib/router.svelte.js';
  import { toast } from '../lib/toast.svelte.js';

  // Alle endringer lagres og tas i bruk med en gang
  $effect(() => { JSON.stringify(settings); saveSettings(); });

  const pct = $derived(Math.round(settings.textScale * 100));
  function reset() { resetSettings(); toast('Innstillingene er satt tilbake til standard'); }
</script>

<TopBar wide title="Innstillinger" back={() => navigate('meg')} />

<div class="page setpage">
 <div class="col">
  <h2 class="section-title first" id="h-vis">Visning</h2>
  <div class="card group" role="group" aria-labelledby="h-vis">
    <fieldset class="row">
      <legend>Tema</legend>
      <div class="seg">
        {#each [['system', 'Som telefonen'], ['light', 'Lyst'], ['dark', 'Mørkt']] as [v, l]}
          <label><input type="radio" name="theme" value={v} bind:group={settings.theme} /><span>{l}</span></label>
        {/each}
      </div>
    </fieldset>

    <div class="row">
      <label for="ts" class="lbl">Tekststørrelse <span class="val">{pct} %</span></label>
      <div class="slider">
        <span aria-hidden="true" class="a-s">A</span>
        <input id="ts" type="range" min="0.85" max="2" step="0.05" bind:value={settings.textScale} aria-valuetext="{pct} prosent" />
        <span aria-hidden="true" class="a-l">A</span>
      </div>
      <div class="preview card" aria-hidden="true">
        <p class="pv-meta">Mia · i dag</p>
        <p class="pv-text">Liv sa «mamma, se!» og pekte på månen for første gang.</p>
      </div>
    </div>

    <fieldset class="row">
      <legend>Skrift i minnene</legend>
      <div class="seg">
        <label><input type="radio" name="ef" value="serif" bind:group={settings.entryFont} /><span class="serif">Klassisk</span></label>
        <label><input type="radio" name="ef" value="sans" bind:group={settings.entryFont} /><span>Lettlest</span></label>
      </div>
    </fieldset>

    <fieldset class="row">
      <legend>Tetthet</legend>
      <div class="seg">
        <label><input type="radio" name="den" value="comfortable" bind:group={settings.density} /><span>Luftig</span></label>
        <label><input type="radio" name="den" value="compact" bind:group={settings.density} /><span>Kompakt</span></label>
      </div>
    </fieldset>
  </div>

  </div>
 <div class="col">
  <h2 class="section-title first" id="h-tilg">Tilgjengelighet</h2>
  <div class="card group" role="group" aria-labelledby="h-tilg">
    <label class="row toggle">
      <span class="grow">Høy kontrast<span class="sub">Tydeligere tekst og kanter</span></span>
      <input type="checkbox" role="switch" bind:checked={settings.contrast} />
    </label>
    <fieldset class="row">
      <legend>Bevegelse og animasjoner</legend>
      <div class="seg">
        <label><input type="radio" name="mo" value="system" bind:group={settings.motion} /><span>Som telefonen</span></label>
        <label><input type="radio" name="mo" value="reduced" bind:group={settings.motion} /><span>Reduser</span></label>
        <label><input type="radio" name="mo" value="full" bind:group={settings.motion} /><span>Vis alle</span></label>
      </div>
    </fieldset>
    <label class="row toggle">
      <span class="grow">Understrek lenker og knapper<span class="sub">Gjør det lettere å se hva som kan trykkes på</span></span>
      <input type="checkbox" role="switch" bind:checked={settings.underline} />
    </label>
    <label class="row toggle">
      <span class="grow">Vibrasjon ved handlinger<span class="sub">Kort vibrasjon når noe er lagret (Android)</span></span>
      <input type="checkbox" role="switch" bind:checked={settings.haptics} />
    </label>
  </div>

  <h2 class="section-title" id="h-opp">Oppførsel</h2>
  <div class="card group" role="group" aria-labelledby="h-opp">
    <div class="row">
      <label for="st" class="lbl">Startside</label>
      <select id="st" class="select" bind:value={settings.startTab}>
        <option value="dagbok">Dagbok</option><option value="album">Album</option><option value="kokebok">Kokebok</option>
      </select>
    </div>
    <div class="row">
      <label for="uq" class="lbl">Bildekvalitet ved opplasting</label>
      <select id="uq" class="select" bind:value={settings.uploadQuality} aria-describedby="uq-h">
        <option value="saver">Spar data</option><option value="standard">Standard</option><option value="high">Høy kvalitet</option>
      </select>
      <span class="hint" id="uq-h">Høy kvalitet gir skarpere bilder, men bruker mer data og lagringsplass.</span>
    </div>
    <label class="row toggle">
      <span class="grow">Legg til sted automatisk<span class="sub">Når du skriver et nytt minne</span></span>
      <input type="checkbox" role="switch" bind:checked={settings.autoLocation} />
    </label>
  </div>

  <p class="hint note">Innstillingene lagres på denne enheten. I neste versjon følger de med kontoen din.</p>
  <button class="btn btn-ghost reset" onclick={reset}>Tilbakestill til standard</button>
 </div>
</div>

<style>
  .group { padding: 0; }
  .row { display: flex; flex-direction: column; gap: var(--s2); padding: var(--s3) var(--s4); border: none; border-bottom: 1px solid var(--border); margin: 0; min-width: 0; }
  .row:last-child { border-bottom: none; }
  legend, .lbl { font-weight: 600; font-size: var(--fs-m); padding: 0; margin-bottom: var(--s2); float: left; width: 100%; }
  fieldset.row > .seg { clear: both; }
  .val { float: right; font-weight: 500; color: var(--text-3); }
  .seg { display: flex; background: var(--surface-2); border-radius: 999px; padding: 4px; gap: 2px; flex-wrap: wrap; }
  .seg label { flex: 1; min-width: max-content; }
  .seg input { position: absolute; opacity: 0; pointer-events: none; }
  .seg span { display: flex; align-items: center; justify-content: center; min-height: 2.75rem; padding: 0 var(--s3); border-radius: 999px; cursor: pointer; font-size: var(--fs-s); font-weight: 600; color: var(--text-2); text-align: center; }
  .seg input:checked + span { background: var(--surface); color: var(--text); box-shadow: var(--shadow); }
  .seg input:focus-visible + span { outline: 3px solid var(--focus); outline-offset: 1px; }
  .serif { font-family: 'Lora', Georgia, serif; }
  .slider { display: flex; align-items: center; gap: var(--s3); }
  .slider input { flex: 1; min-height: var(--tap); accent-color: var(--accent); }
  .a-s { font-size: 0.875rem; } .a-l { font-size: 1.5rem; font-weight: 600; }
  .preview { padding: var(--s3) var(--s4); box-shadow: none; }
  .pv-meta { font-size: var(--fs-xs); color: var(--text-3); }
  .pv-text { font-family: var(--font-entry); font-size: 1.0625rem; line-height: 1.6; }
  .toggle { flex-direction: row; align-items: center; cursor: pointer; min-height: 3.5rem; }
  .toggle .grow { flex: 1; font-weight: 600; }
  .sub { display: block; font-weight: 400; font-size: var(--fs-xs); color: var(--text-3); }
  .toggle input { appearance: none; width: 3.25rem; height: 2rem; border-radius: 999px; background: var(--surface-3); border: 2px solid var(--border-strong); position: relative; cursor: pointer; flex-shrink: 0; transition: background var(--motion); }
  .toggle input::after { content: ''; position: absolute; top: 2px; left: 2px; width: 1.5rem; height: 1.5rem; border-radius: 50%; background: var(--surface); box-shadow: 0 1px 3px rgba(0,0,0,.3); transition: transform var(--motion); }
  .toggle input:checked { background: var(--accent); border-color: var(--accent); }
  .toggle input:checked::after { transform: translateX(1.25rem); }
  @media (min-width: 64rem) {
    .setpage { max-width: 70rem; display: grid; grid-template-columns: 1fr 1fr; gap: var(--s6); align-items: start; padding: var(--s5) var(--s6); }
    .first { margin-top: 0; }
    .reset { margin-left: 0; }
  }
  .note { margin: var(--s4) var(--s1) 0; }
  .reset { margin: var(--s3) auto 0; display: flex; }
</style>
