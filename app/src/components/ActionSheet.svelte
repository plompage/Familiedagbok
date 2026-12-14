<script>
  import Sheet from './Sheet.svelte';
  import { closeOverlay } from '../lib/router.svelte.js';
  let { title, actions = [] } = $props();
  // Lukker arket først, og kjører handlingen når historikken har landet
  async function run(a) {
    await closeOverlay();
    a.run();
  }
</script>

<Sheet {title} size="auto">
  <ul class="list">
    {#each actions as a}
      <li>
        <button class="list-row" class:danger={a.danger} onclick={() => run(a)}>
          {#if a.icon}<a.icon size={22} aria-hidden="true" />{/if}
          <span class="grow">{a.label}{#if a.sub}<span class="sub">{a.sub}</span>{/if}</span>
        </button>
      </li>
    {/each}
  </ul>
</Sheet>

<style>
  .danger { color: var(--danger); font-weight: 600; }
  ul { margin: calc(-1 * var(--s4)); }
</style>
