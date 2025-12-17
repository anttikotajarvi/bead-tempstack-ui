<script lang="ts">
  import type {
    TTDir,
    TTFunctionLog,
    TTLiteralLog,
    TTNode,
  } from "tempstack/types/report";
  import * as Item from "$lib/shadcn/ui/item";
  import { Badge } from "$lib/shadcn/ui/badge";
  import { Separator } from "$lib/shadcn/ui/separator";
  import { dirTypeDisplayName, nodeTypeDisplayName, objFromPath } from "./util";

  // highlight.js setup
  import hljs from "highlight.js/lib/core";
  import javascript from "highlight.js/lib/languages/javascript";
  import json from "highlight.js/lib/languages/json";
  import { Button } from "$lib/shadcn/ui/button";
  import { ListPlus } from "lucide-svelte";

  hljs.registerLanguage("javascript", javascript);
  hljs.registerLanguage("json", json);

  function highlight(node: HTMLElement, lang: "javascript" | "json") {
    node.classList.add(`language-${lang}`);
    hljs.highlightElement(node);

    return {
      update(newLang: "javascript" | "json") {
        node.classList.remove("language-javascript", "language-json");
        node.classList.add(`language-${newLang}`);
        hljs.highlightElement(node);
      },
    };
  }

  let {
    node,
    onQueuePush
  }: {
    node: TTNode;
    onQueuePush: () => void;
  } = $props();
</script>

{#snippet pathView(path: string[])}
  <code>{JSON.stringify(objFromPath(path, {}), null, 2)}</code>
{/snippet}

{#snippet ttFunction(node: TTFunctionLog)}
  <div class="space-y-4">
    <div class="space-y-2">
      <h3 class="text-sm font-semibold text-muted-foreground">
        Function details
      </h3>
      <div class="grid gap-2 text-sm">
        <div class="flex justify-between gap-4">
          <span class="text-muted-foreground">Name</span>
          <span class="font-mono break-all">{node.name}</span>
        </div>
        <div class="flex justify-between gap-4">
          <span class="text-muted-foreground">Node type</span>
          <span class="font-mono">{node.nodeType}</span>
        </div>
        <div class="flex justify-between gap-4">
          <span class="text-muted-foreground">usesApply</span>
          <span class="font-mono">{node.usesApply ? "true" : "false"}</span>
        </div>
        <div class="flex justify-between gap-4">
          <span class="text-muted-foreground">Anchor</span>
          <span class="font-mono">{@render pathView(node.anchor)}</span>
        </div>
        <div class="flex justify-between gap-4">
          <span class="text-muted-foreground">Arguments</span>
          <span class="font-mono">
            {#if Array.isArray(node.args) && node.args.length > 0}
              <ul class="text-xs flex gap-1">
                {#each node.args as arg, i}
                  <Badge variant="primary" class="shrink-0">
                    {arg}
                  </Badge>
                {/each}
              </ul>
            {:else}
              <p class="text-xs text-muted-foreground italic">No args.</p>
            {/if}
          </span>
        </div>
      </div>
    </div>

    <Separator />

    <div class="space-y-2">
      <h4
        class="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
      >
        Source
      </h4>
      <pre class="text-xs p-0 grid w-full">
        <code class="rounded-md" use:highlight={"javascript"}
          >{node.content}</code
        >
      </pre>
    </div>
  </div>
{/snippet}

{#snippet ttLiteral(node: TTLiteralLog)}
  <div class="space-y-4">
    <div class="space-y-2">
      <h3 class="text-sm font-semibold text-muted-foreground">
        Literal details
      </h3>
      <div class="grid gap-2 text-sm">
        <div class="flex justify-between gap-4">
          <span class="text-muted-foreground">Name</span>
          <span class="font-mono break-all">{node.name}</span>
        </div>
        <div class="flex justify-between gap-4">
          <span class="text-muted-foreground">Node type</span>
          <span class="font-mono">{node.nodeType}</span>
        </div>
        <div class="flex justify-between gap-4">
          <span class="text-muted-foreground">Anchor</span>
          <span class="font-mono">{@render pathView(node.anchor)}</span>
        </div>
      </div>
    </div>

    <Separator />

    <div class="space-y-2">
      <h4
        class="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
      >
        Content (JSON)
      </h4>
      <pre class="max-h-[400px] grid w-full">
        <code class="rounded-md" use:highlight={"json"}>
{JSON.stringify(node.content, null, 2)}
        </code>
      </pre>
    </div>
  </div>
{/snippet}

{#snippet ttDir(node: TTDir)}
  <div class="space-y-3">
    <h3 class="text-sm font-semibold text-muted-foreground">
      Directory details
    </h3>
    <div class="grid gap-2 text-sm">
      <div class="flex justify-between gap-4">
        <span class="text-muted-foreground">Name</span>
        <span class="font-mono break-all">{node.name}</span>
      </div>
      <div class="flex justify-between gap-4">
        <span class="text-muted-foreground">Dir type</span>
        <span class="font-mono">{node.dirType}</span>
      </div>
      <div class="flex justify-between gap-4">
        <span class="text-muted-foreground">Children</span>
        <span class="font-mono">
          {Object.keys(node.children).length}
        </span>
      </div>
    </div>
  </div>
{/snippet}


<span class="ml-auto flex w-max min-w-130">
  <Separator orientation="vertical" class="mb-4" />

<Item.Root class="block p-4 space-y-3 ">
  <Item.Title class="flex items-center justify-between gap-2 w-full">
    <div class="flex flex-col gap-1">
      <span class=
      {[
         "text-base font-semibold leading-tight",
        node.nodeType === "dir"
          ? node.dirType == "anchor-dir"
            ? "tt-dir-color"
            : "tt-group-color"
          : node.nodeType === "template-function"
            ? "tt-function-color"
            : "tt-literal-color",
      ]}>
        {node.name == "" ? "n/a" : node.name}
      </span>
    </div>
    <Badge
      variant="info"
      class={[
        "shrink-0",
        node.nodeType === "dir"
          ? node.dirType == "anchor-dir"
            ? "tt-dir-color"
            : "tt-group-color"
          : node.nodeType === "template-function"
            ? "tt-function-color"
            : "tt-literal-color",
      ]}
    >
      {node.nodeType === "dir"
        ? dirTypeDisplayName(node.dirType)
        : nodeTypeDisplayName(node.nodeType)}
    </Badge>
      {#if node.nodeType !== "dir"}
      <div class="ml-auto">
        <Button onclick={onQueuePush} size="sm" variant="ghost">
          <ListPlus />Add
        </Button>
      </div>
      {/if}

  </Item.Title>

  <Item.Description class="text-xs text-muted-foreground space-y-1">
    <div class="flex flex-col">
      <span class="font-semibold">Local path</span>
      <span class="font-mono break-all text-blue-500">
        {JSON.stringify(node.localPath)}<br />
      </span>
    </div>
    <div class="flex flex-col">
      <span class="font-semibold">Filesystem path</span>
      <span class="font-mono break-all">
        {node.fsPath}
      </span>
    </div>
  </Item.Description>

  <Item.Content class="pt-3 border-t border-border">
    {#if node.nodeType === "dir"}
      {@render ttDir(node as TTDir)}
    {:else if node.nodeType === "template-function"}
      {@render ttFunction(node as TTFunctionLog)}
    {:else if node.nodeType === "template-literal"}
      {@render ttLiteral(node as TTLiteralLog)}
    {/if}
  </Item.Content>
</Item.Root>
</span>
