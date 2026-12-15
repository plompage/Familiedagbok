<script>
  import Sheet from './Sheet.svelte';
  import RecipeDetail from './RecipeDetail.svelte';
  import { app } from '../lib/state.svelte.js';
  let { id } = $props();
  const r = $derived(app.recipes.find((x) => x.id === id));
</script>

{#if r}
  <Sheet title={r.title}>
    <RecipeDetail {id} />
  </Sheet>
{/if}
