<script>
  let { label, icon: Icon, onclick } = $props();
</script>
<button class="fab" {onclick} aria-label={label}><Icon size={24} aria-hidden="true" /><span>{label}</span></button>
<style>
  .fab {
    position: fixed; z-index: 90;
    right: max(var(--s4), env(safe-area-inset-right));
    bottom: calc(var(--nav-h) + var(--s4) + env(safe-area-inset-bottom));
    display: inline-flex; align-items: center; gap: var(--s2);
    min-height: 3.5rem; padding: 0 var(--s5) 0 var(--s4);
    border-radius: 1.125rem; border: none; cursor: pointer;
    background: var(--accent); color: var(--accent-text);
    font-size: var(--fs-m); font-weight: 700; box-shadow: var(--shadow-l);
    transition: transform var(--motion);
  }
  .fab:active { transform: scale(0.96); }
  @media (min-width: 52rem) { .fab { bottom: var(--s5); right: var(--s5); } }
</style>
