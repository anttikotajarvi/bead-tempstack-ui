<script lang="ts">
  import type { TTFunctionLog, TTLiteralLog } from "tempstack/types/report";
  import { Badge } from "$lib/shadcn/ui/badge";

  let {
    node
  }: {
    node: TTLiteralLog | TTFunctionLog
  } = $props();
</script>
<li class="log-entry">
  <span>{node.name}</span>
  {#if node.nodeType === 'template-function'}
    <Badge variant="primary">Function</Badge>
  {:else if node.nodeType === 'template-literal'}
    <Badge variant="secondary">Literal</Badge>
  {/if}
</li>