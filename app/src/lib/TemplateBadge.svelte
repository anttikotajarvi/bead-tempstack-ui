<script lang="ts">
  import type { TTNode } from "tempstack/types/report";
  import { Badge } from "$lib/shadcn/ui/badge";
  import {
    nodeTypeDisplayName,
    nodeTypeDisplayNameShort,
  } from "./template-tree/util";

  let {
    type,
    variant,
    short = false,
  }: {
    type: TTNode["nodeType"]; // "template-literal" | "template-function" | "dir"
    variant: "default" | "filled";
    short?: boolean;
  } = $props();

  const colorVarByType: Record<TTNode["nodeType"], string> = {
    "template-function": "var(--color-tt-function)",
    "template-literal": "var(--color-tt-literal)",
    dir: "var(--color-tt-dir)",
  };

  const color = $derived(colorVarByType[type]);

  const style = $derived.by(() => {
    if (variant === "filled") {
      return `background-color: ${color}; color: white; border-color: ${color};`;
    }
    // default: colored text, keep outline look
    return `color: ${color}; border-color: color-mix(in oklab, ${color} 55%, transparent);`;
  });
</script>

<Badge variant="outline" {style}>
  {#if short}
    {nodeTypeDisplayNameShort(type)}
  {:else}
    {nodeTypeDisplayName(type)}
  {/if}
</Badge>
