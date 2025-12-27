<script lang="ts">
  import { Badge } from "$lib/shadcn/ui/badge";
  import type { TTDirType } from "tempstack/types/report";
  import {
    dirTypeDisplayName,
    dirTypeDisplayNameShort,
  } from "./template-tree/util";

  let {
    type,
    variant,
    short = false,
  }: {
    type: TTDirType; // "root" | "anchor-dir" | "group-dir" | "hidden-dir" | "array-dir"
    variant: "default" | "filled";
    short?: boolean;
  } = $props();

  const colorVarByType: Record<TTDirType, string> = {
    root: "var(--color-tt-root)",
    "anchor-dir": "var(--color-tt-anchor)",
    "array-dir": "var(--color-tt-array)",
    "group-dir": "var(--color-tt-group)",
    "hidden-dir": "var(--color-tt-hidden)",
  };

  const color = $derived(colorVarByType[type]);

  const style = $derived.by(() => {
    if (variant === "filled") {
      return `background-color: ${color}; color: white; border-color: ${color};`;
    }
    return `color: ${color}; border-color: color-mix(in oklab, ${color} 55%, transparent);`;
  });
</script>

<Badge variant="outline" {style}>
  {#if short}
    {dirTypeDisplayNameShort(type)}
  {:else}
    {dirTypeDisplayName(type)}
  {/if}
</Badge>
