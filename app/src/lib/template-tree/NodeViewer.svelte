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
  import {
    dirTypeDisplayName,
    displayPathFromNode,
    nodeTypeDisplayName,
    objFromLanding,
    objFromPath,
  } from "./util";

  // highlight.js setup
  import hljs from "highlight.js/lib/core";
  import javascript from "highlight.js/lib/languages/javascript";
  import json from "highlight.js/lib/languages/json";
  import { Button } from "$lib/shadcn/ui/button";
  import { ListPlus } from "lucide-svelte";
  import { getConfig } from "tempstack";
  import TemplateBadge from "../TemplateBadge.svelte";
  import DirBadge from "../DirBadge.svelte";

  hljs.registerLanguage("javascript", javascript);
  hljs.registerLanguage("json", json);

  type HLParams = { lang: "javascript" | "json"; code: string };

  function highlight(node: HTMLElement, params: HLParams) {
    const apply = ({ lang, code }: HLParams) => {
      // reset to plain text so Svelte/hljs don't fight
      node.classList.remove("language-javascript", "language-json");
      node.classList.add(`language-${lang}`);

      node.textContent = code;

      // hljs v11 uses this flag to skip re-highlighting
      delete (node as any).dataset.highlighted;

      hljs.highlightElement(node);
    };

    apply(params);

    return {
      update(next: HLParams) {
        apply(next);
      },
    };
  }
  let {
    node,
    onQueuePush,
  }: {
    node: TTNode;
    onQueuePush: () => void;
  } = $props();
</script>

{#snippet pathView(node: TTNode, dropLeafName = true)}
  {@const cfg = getConfig()}
  {@const p = displayPathFromNode(node, cfg, { dropLeafName })}
  {@const isArray =
    node.nodeType === "template-literal" ||
    node.nodeType === "template-function"
      ? node.isArrayContributor
      : false}

  <code
    class="rounded-md"
    use:highlight={{
      lang: "javascript",
      code: JSON.stringify(
        objFromLanding(p, "__THIS__", { arrayContributor: isArray }),
        null,
        2
      )
        .replaceAll('"__THIS__"', "this")
        .replaceAll('"..."', "..."),
    }}
  ></code>
{/snippet}

{#snippet pathViewOld(path: string[])}
  {@const TOKEN = "%%__THIS__%%"}
  {@const json = JSON.stringify(objFromPath(path, TOKEN), null, 2)}

  {@const esc = (s: string) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;")}

  {@const html = esc(json).replace(
    esc(`"${TOKEN}"`),
    `<span class="this">THIS</span>`
  )}

  <pre class="pre"><code class="code">{@html html}</code></pre>

  <style>
    .pre {
      margin: 0;
    }
    .code {
      white-space: pre;
    }
    .this {
      font-weight: 700;
      text-decoration: underline;
    }
  </style>
{/snippet}

{#snippet ttFunction(node: TTFunctionLog)}
  {@const path = node.localPath.slice(0, -1)}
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
          <span class="text-muted-foreground">isArrayContributor</span>
          <span class="font-mono"
            >{node.isArrayContributor ? "true" : "false"}</span
          >
        </div>
        <div class="flex justify-between gap-4">
          <span class="text-muted-foreground">usesApply</span>
          <span class="font-mono">{node.usesApply ? "true" : "false"}</span>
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
        <code
          class="rounded-md"
          use:highlight={{ lang: "javascript", code: node.content }}></code>
        </pre>
    </div>
    <div class="space-y-2">
      <h4
        class="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
      >
        Anchor
      </h4>

      <pre class="max-h-[400px] grid w-full">{@render pathView(node)}</pre>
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
          <span class="text-muted-foreground">isArrayContributor</span>
          <span class="font-mono"
            >{node.isArrayContributor ? "true" : "false"}</span
          >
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
        <code
          class="rounded-md"
          use:highlight={{
            lang: "json",
            code: JSON.stringify(node.content, null, 2),
          }}></code>
      </pre>
    </div>
    <div class="space-y-2">
      <h4
        class="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
      >
        Anchor
      </h4>
      <pre class="max-h-[400px] grid w-full">
        {@render pathView(node)}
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
    <div class="space-y-2">
      <h4
        class="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
      >
        Anchor (JSON)
      </h4>
      <pre class="max-h-[400px] grid w-full">
        {@render pathView(node, false)}
      </pre>
    </div>
  </div>
{/snippet}

<span class="ml-auto flex flex-wrap w-fit">
  <Separator orientation="vertical" class="mb-4" />

  <Item.Root class="block p-4 space-y-3 ">
    <Item.Title class="flex items-center justify-between gap-2 w-full">
      <div class="flex flex-col gap-1">
        <span
          class={[
            "text-base font-semibold leading-tight",
            node.nodeType === "dir"
              ? node.dirType == "anchor-dir"
                ? "tt-dir-color"
                : "tt-group-color"
              : node.nodeType === "template-function"
                ? "tt-function-color"
                : "tt-literal-color",
          ]}
        >
          {node.name == ""
            ? node.localPath.length == 0
              ? "Root"
              : "n/a"
            : node.name}
        </span>
      </div>

      {#if node.nodeType === "dir"}
        <DirBadge type={node.dirType} variant="filled" />
      {:else}
        <TemplateBadge type={node.nodeType} variant="filled" />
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
