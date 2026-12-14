<script>
  import { BookOpen, Images, ChefHat, UserRound } from '@lucide/svelte';
  import { tab, navigate } from '../lib/router.svelte.js';
  const items = [
    { id: 'dagbok', label: 'Dagbok', icon: BookOpen },
    { id: 'album', label: 'Album', icon: Images },
    { id: 'kokebok', label: 'Kokebok', icon: ChefHat },
    { id: 'meg', label: 'Meg', icon: UserRound }
  ];
</script>

<nav class="nav" aria-label="Hovedmeny">
  {#each items as it (it.id)}
    {@const active = tab() === it.id}
    <a href="#/{it.id}" class="item" class:active aria-current={active ? 'page' : undefined}
       onclick={(e) => { e.preventDefault(); navigate(it.id); }}>
      <span class="pill"><it.icon size={24} strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" /></span>
      <span class="label">{it.label}</span>
    </a>
  {/each}
</nav>

<style>
  .nav {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 100;
    display: grid; grid-template-columns: repeat(4, 1fr);
    min-height: calc(var(--nav-h) + env(safe-area-inset-bottom));
    padding: var(--s1) max(var(--s2), env(safe-area-inset-right)) env(safe-area-inset-bottom) max(var(--s2), env(safe-area-inset-left));
    background: color-mix(in srgb, var(--surface) 94%, transparent);
    -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
    border-top: 1px solid var(--border);
  }
  .item {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
    min-height: var(--tap); min-width: 0; text-decoration: none; color: var(--text-3);
    font-size: clamp(0.75rem, var(--fs-xs), 15px); font-weight: 500; text-align: center; line-height: 1.15;
  }
  .pill { display: flex; align-items: center; justify-content: center; width: min(4rem, 64px, 100%); height: min(2rem, 40px); border-radius: 999px; transition: background var(--motion); }
  .label { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 0 2px; }
  .active { color: var(--text); font-weight: 700; }
  .active .pill { background: var(--accent-soft); color: var(--on-accent-soft); }
  /* Nettbrett og PC: sidemeny til venstre */
  @media (min-width: 52rem) {
    .nav {
      top: 0; right: auto; width: 6.5rem; grid-template-columns: 1fr; grid-auto-rows: 5rem; align-content: start;
      padding: calc(var(--s6) + 3rem) 0 var(--s4); border-top: none; border-right: 1px solid var(--border);
    }
  }
</style>
