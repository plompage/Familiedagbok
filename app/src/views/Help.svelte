<script>
  import TopBar from '../components/TopBar.svelte';
  import { navigate } from '../lib/router.svelte.js';
  const faq = [
    ['Hvordan skriver jeg et nytt minne?', 'Trykk på den store «Nytt minne»-knappen nederst til høyre i Dagbok eller Album. Velg hvem minnet gjelder, skriv, legg gjerne til bilder, og trykk Lagre.'],
    ['Jeg slettet noe ved en feil', 'Trykk «Angre» i meldingen som dukker opp nederst. Den står i omtrent åtte sekunder, og stopper mens du holder fingeren eller pekeren på den.'],
    ['Teksten er for liten eller for stor', 'Gå til Meg → Innstillinger → Tekststørrelse. Du kan også velge mørkt tema, høy kontrast og en mer lettlest skrift der.'],
    ['Hvordan legger jeg appen på hjemskjermen?', 'iPhone: åpne siden i Safari, trykk Del-knappen og velg «Legg til på Hjem-skjerm». Android: åpne menyen i Chrome og velg «Installer app».'],
    ['Hvordan får noen andre bli med?', 'Gå til Meg og trykk «Send invitasjon», eller gi dem familiekoden. De lager en konto og skriver inn koden.'],
    ['Ser andre i familien det jeg skriver?', 'Ja. Alt i dagboken deles med alle i familien som er med i appen. Ingen utenfor familien kan se det.']
  ];
</script>

<TopBar wide title="Hjelp" back={() => navigate('meg')} />

<div class="page narrowdesk">
  <h2 class="section-title">Vanlige spørsmål</h2>
  <div class="card faq">
    {#each faq as [q, a]}
      <details><summary>{q}</summary><p>{a}</p></details>
    {/each}
  </div>

  <h2 class="section-title">Gi tilbakemelding</h2>
  <div class="card box">
    <p>Er noe vanskelig å bruke, eller savner du noe? Si fra til den som er admin i familien, så blir det fikset.</p>
  </div>
</div>

<style>
  .faq details { border-bottom: 1px solid var(--border); }
  .faq details:last-child { border-bottom: none; }
  .faq summary { min-height: 3.25rem; display: flex; align-items: center; padding: var(--s2) var(--s4); font-weight: 600; cursor: pointer; list-style-position: inside; }
  .faq p { padding: 0 var(--s4) var(--s4); color: var(--text-2); }
  .box { padding: var(--s4); display: flex; flex-direction: column; gap: var(--s3); align-items: flex-start; }
</style>
