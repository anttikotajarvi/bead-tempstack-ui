<script lang="ts">
  import type {
    TemplateTreeRep,
    TTDir,
    TTFunctionLog,
    TTLiteralLog,
    TTNode,
  } from "tempstack/types/report";
  import { Badge } from "../shadcn/ui/badge";
  import UnstyledButton from "../generic/UnstyledButton.svelte";
  import { Button } from "../shadcn/ui/button";
  import TemplateBadge from "../TemplateBadge.svelte";

  let {
    tree,
    selectedNode = $bindable(null),
    onQueuePush,
  }: {
    tree: TemplateTreeRep;
    selectedNode: TTNode | null;
    onQueuePush: (node: TTLiteralLog | TTFunctionLog) => void;
  } = $props();

  function handleNodeClick(node: TTNode) {
    selectedNode = node;
  }
</script>

{#snippet nodeName(node: TTNode)}
  {#if node.fsPath == selectedNode?.fsPath}
    <u>{node.name}</u>
  {:else}
    {node.name}
  {/if}
{/snippet}
{#snippet ttFunction(log: TTFunctionLog)}
  <li class="tt-template tt-function">
    <Button variant="ghost" class="p-1" onclick={() => onQueuePush(log)}>
      +</Button
    >
    <UnstyledButton onclick={() => handleNodeClick(log)}>
      <span>{@render nodeName(log)}</span>
      <TemplateBadge type="template-function" variant="default" short={true} />
    </UnstyledButton>
  </li>
{/snippet}

{#snippet ttLiteral(log: TTLiteralLog)}
  <li class="tt-template tt-literal">
    <Button variant="ghost" class="p-1" onclick={() => onQueuePush(log)}>
      +</Button
    >
    <UnstyledButton onclick={() => handleNodeClick(log)}>
      <span>{@render nodeName(log)}</span>
      <TemplateBadge type="template-literal" variant="default" short={true} />
    </UnstyledButton>
  </li>
{/snippet}

{#snippet ttDir(dir: TTDir)}
  <li class="tt-dir {dir.dirType}">
    <details open>
      <summary>
        <UnstyledButton onclick={() => handleNodeClick(dir)}>
          <span>{@render nodeName(dir)}</span>
        </UnstyledButton>
      </summary>

      {#if Object.keys(dir.children).length > 0}
        <ul class="tt-children">
          {#each Object.entries(dir.children) as [key, child] (key)}
            {#if child.nodeType === "dir"}
              {@render ttDir(child as TTDir)}
            {:else if child.nodeType === "template-function"}
              {@render ttFunction(child as TTFunctionLog)}
            {:else if child.nodeType === "template-literal"}
              {@render ttLiteral(child as TTLiteralLog)}
            {/if}
          {/each}
        </ul>
      {/if}
    </details>
  </li>
{/snippet}
<div class="template-tree">
  {#if Object.keys(tree.tree.children).length > 0}
    <ul class="">
      {#each Object.entries(tree.tree.children) as [key, child] (key)}
        {#if child.nodeType === "dir"}
          {@render ttDir(child as TTDir)}
        {:else if child.nodeType === "template-function"}
          {@render ttFunction(child as TTFunctionLog)}
        {:else if child.nodeType === "template-literal"}
          {@render ttLiteral(child as TTLiteralLog)}
        {/if}
      {/each}
    </ul>
  {/if}
</div>

<style>
  .template-tree {
    list-style-type: none;
    padding-left: 1em;
    font-family: monospace;
    font-size: large;
    width: max-content;
  }

  .tt-dir > details > summary {
    cursor: pointer;
  }

  .tt-children {
    list-style-type: none;
    padding-left: 1em;
    border-left: 1px solid var(--border);
  }

  .anchor-dir > * > summary {
    color: var(--accent-foreground);
    font-weight: bold;
    color: var(--color-tt-anchor);
  }

  .group-dir > * > summary {
    font-weight: 600;
    color: var(--color-tt-group);
  }
  .hidden-dir > * > summary {
    font-weight: 100;
    color: var(--color-tt-hidden);
  }

  .array-dir > * > summary {
    font-weight: 100;
    color: var(--color-tt-array);
  }

  .tt-template {
    display: flex;
    align-items: center;
    gap: 0.5em;
    font-weight: bold;
    cursor: pointer;
  }

  .tt-function span {
    color: var(--color-tt-function);
  }

  .tt-literal span {
    color: var(--color-tt-literal);
  }
</style>
