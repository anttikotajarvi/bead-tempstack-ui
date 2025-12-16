<script lang="ts">
  import type { HTMLButtonAttributes } from "svelte/elements";

  let {
    onclick,
    children
  }: HTMLButtonAttributes = $props();

  let el: HTMLButtonElement | null = null;

  function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement; }) {
    // make sure this is the current tab-focus element after click
    el?.focus();
    onclick?.(event);
  }
</script>

<button
  type="button"
  bind:this={el}
  class="title-button"
  onclick={handleClick}
>
  {@render children?.()}
</button>

<style>
  .title-button {
    /* minimal reset, layout comes from parent */
    padding: 0;
    margin: 0;
    border: none;
    background: none;
    font: inherit;
    color: inherit;
    cursor: pointer;

    display: inline-flex;
    align-items: center;
    gap: 0.5em;
  }
</style>
