<script lang="ts">
  import type { TTLiteralLog, TTFunctionLog } from "tempstack/types/report";
  import { type JsonObject, type JsonValue } from "tempstack/types/index";

  import * as Item from "$lib/shadcn/ui/item";
  import { Button, Root } from "$lib/shadcn/ui/button";
  import { Badge } from "$lib/shadcn/ui/badge";
  import { Separator } from "$lib/shadcn/ui/separator";
  import { nodeTypeDisplayName } from "./util";
  import { SvelteMap } from "svelte/reactivity";
  import {
    JSONEditor,
    type Content,
    Mode,
  } from "svelte-jsoneditor";
  import {
    ArrowDown,
    ArrowUp,
    Braces,
    FilePenLine,
    ListTree,
    Plus,
  } from "lucide-svelte";
  import { untrack } from "svelte";
  import RenameInput from "../generic/RenameInput.svelte";
  import * as Card from "$lib/shadcn/ui/card";
  import type { RenderOperation } from "@shared/types";
  type QueueItem = TTLiteralLog | TTFunctionLog;

  let {
    items = $bindable(new SvelteMap<string, QueueItem>()),
    onSubmit,
  }: {
    items: SvelteMap<string, QueueItem>;
    onSubmit?: (op: RenderOperation) => void;
  } = $props();

  /**
   * The typing on the JSONEditor is weird so this will be  mess
   */

  let args = $state<Content>({ text: "{}" });
  function addParam(name: string, value: unknown) {
    if (!argsOut) return;
    console.log("a");
    if (typeof (args as any).json === "object") {
      console.log("a.1");

      (args as any).json[name] = value;
    } else if (typeof (args as any).text === "string") {
      console.log("a.2");

      const obj = { ...argsOut }; // Shallow copy;
      console.log(typeof obj[name]);
      if (typeof obj[name] !== "undefined") return;
      console.log("a.3");

      obj[name] = value as any;
      args = { text: JSON.stringify(obj, null, 2) };
    }
  }
  let argsOut = $derived.by<JsonObject | null>(() => {
    void args;
    if ((args as any).json) {
      return (args as any).json;
    }

    if (typeof (args as any).text == "undefined") {
      return null;
    }

    // Text
    const text = (args as any).text as string;
    try {
      const out = JSON.parse(text);
      if (typeof out != "object") return null;
      return out;
    } catch (e) {
      return null;
    }
  });
  let editorMode = $state<"tree" | "text">("text");

  let order = $state<string[]>([]);

  $effect(() => {
    // Update order when items change
    const keys = Array.from(items.keys());
    untrack(() => {
      const newArgs = new Set<string>();

      // Remove any keys that are no longer in items
      order = order.filter((key) => items.has(key));
      // Add any new keys to the end of the order
      for (const key of keys) {
        if (!order.includes(key)) {
          order = [...order, key];

          // Extract args from newly added item if function
          const item = items.get(key);
          if (item && item.nodeType === "template-function") {
            item.args.forEach((arg) => {
              newArgs.add(arg);
            });
          }
        }
      }
      // Add new args
      newArgs.forEach((arg) => {
        const existing = argsOut ? Object.keys(argsOut) : [];
        if (!existing.includes(arg)) {
          addParam(arg, true);
        }
      });
    });
  });

  function moveItem(index: number, delta: number): boolean {
    const newIndex = index + delta;
    if (newIndex < 0 || newIndex >= order.length) return false;

    const next = order.slice();
    const tmp = next[index];
    next[index] = next[newIndex];
    next[newIndex] = tmp;
    order = next;
    return true;
  }

  function removeAt(index: number) {
    const id = order[index];
    if (!id) return;

    items.delete(id);
    const next = order.slice();
    next.splice(index, 1);
    order = next;
  }

  function clearQueue() {
    if (!items.size) return;
    items.clear();
    order = [];
  }

  function nodeLabel(node: QueueItem): string {
    return nodeTypeDisplayName(node.nodeType);
  }

  function addParamRow() {
    const existing = new Set(Object.keys(argsOut ?? {}));
    let base = "param";
    let idx = 1;
    let key = base;
    while (existing.has(key)) key = `${base}${idx++}`;
    console.log("add param", key);
    addParam(key, true);
  }

  function handleSubmit() {
    if (!onSubmit) return;
    const op: RenderOperation = {
      name: opName,
      arguments: argsOut ?? {},
      templates: order.map((key) => items.get(key)!.localPath.join("/")),
    };

    onSubmit(op);
  }
  function opNameFromTime() {
    const now = new Date();
    return `op-${now.getFullYear()}${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}${now.getDate().toString().padStart(2, "0")}-${now
      .getHours()
      .toString()
      .padStart(2, "0")}${now.getMinutes().toString().padStart(2, "0")}${now
      .getSeconds()
      .toString()
      .padStart(2, "0")}`;
  }
  let opName = $state<string>(opNameFromTime());
</script>

<Card.Root class="space-y-4 p-4 max-w-[1000px]">
  <!-- Header + controls -->
  <Card.Header>
    <Card.Title>Render Queue</Card.Title>
    <div class="flex flex-col">
      <span class="flex items-center gap-2">
        <FilePenLine size={16} />
        <RenameInput
          bind:value={opName}
          validate={(str) => {
            // Is valid filename
            return !/[\/\\?%*:|"<>]/.test(str) && str.length > 0;
          }}
          class="text-lg font-semibold leading-tight"
        />
      </span>
      <p class="text-xs text-muted-foreground">Operation name</p>

    </div>


  </Card.Header>

  <Separator class="m-0" />
  <!-- Queue -->
  <Card.Content class="space-y-3">
    <div class="flex items-center justify-between gap-2">
      <div class="flex flex-col">
        <h3
          class="text-xs font-semibold tracking-wide uppercase text-muted-foreground"
        >
          Templates
        </h3>
        <p class="text-[11px] text-muted-foreground">
          {#if order.length === 0}
            No templates in queue.
          {:else}
            {order.length} template{order.length === 1 ? "" : "s"} in queue.
          {/if}
        </p>
      </div>
      <span>
        <Button
          size="sm"
          variant="outline"
          onclick={clearQueue}
          disabled={order.length === 0}
        >
          Clear
        </Button>
        <Button size="sm" onclick={handleSubmit} disabled={order.length === 0}>
          Render
        </Button>
      </span>
    </div>
    <div
      class="block bg-card p-3 shadow-sm space-y-2 max-h-[220px] overflow-y-auto"
    >
      {#if order.length === 0}
        <p class="text-xs text-muted-foreground italic">
          Add template functions or literals from the tree to see them here.
        </p>
      {:else}
        <ul class="flex flex-col gap-2">
          {#each order as id, index (index)}
            {@const item = items.get(id)!}
            <li>
              <Item.Title class="flex items-center justify-between gap-2">
                <span class="flex flex-col">
                  <!-- Move up -->
                  <Button
                    size="icon"
                    variant="ghost"
                    class="p-0 h-min"
                    onclick={() => moveItem(index, -1)}
                    disabled={index === 0}
                    aria-label="Move up"
                  >
                    <ArrowUp size={16} />
                  </Button>

                  <!-- Move down -->
                  <Button
                    size="icon"
                    variant="ghost"
                    class="p-0 h-min"
                    onclick={() => moveItem(index, 1)}
                    disabled={index === order.length - 1}
                    aria-label="Move down"
                  >
                    <ArrowDown size={16} />
                  </Button>
                </span>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2">
                    <span class="text-xs text-muted-foreground font-mono">
                      #{index + 1}
                    </span>
                    <span
                      class="truncate text-sm font-medium"
                      style:color={item.nodeType === "template-function"
                        ? "var(--color-tt-function)"
                        : "var(--color-tt-literal)"}
                    >
                      {item.name}
                    </span>
                    <Badge
                      variant="outline"
                      class={[
                        "text-[11px] px-2 py-0 text-white",
                        item.nodeType === "template-function"
                          ? "bg-[var(--color-tt-function)]"
                          : "bg-[var(--color-tt-literal)]",
                      ]}
                    >
                      {nodeLabel(item)}
                    </Badge>
                  </div>
                  <div
                    class="mt-0.5 text-[11px] text-muted-foreground font-mono truncate"
                  >
                    {item.localPath.join("/")}
                  </div>
                </div>

                <!-- Remove -->
                <Button
                  size="icon"
                  variant="ghost"
                  class="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onclick={() => removeAt(index)}
                  aria-label="Remove from queue"
                >
                  ✕
                </Button>
              </Item.Title>

              {#if index < order.length - 1}
                <Separator class="my-1" />
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </Card.Content>
  <!-- Arguments editor -->
  <Card.Content class="space-y-3">
    <div class="flex items-center justify-between gap-2">
      <div class="flex flex-col">
        <h3
          class="text-xs font-semibold tracking-wide uppercase text-muted-foreground"
        >
          Arguments
        </h3>
        <p class="text-[11px] text-muted-foreground">
          Argument object passed into function templates
        </p>
      </div>
      <span>
        <Button
          variant="primary"
          disabled={editorMode == "tree"}
          onclick={() => (editorMode = "tree")}><ListTree /> Tree</Button
        >
        <Button
          variant="primary"
          disabled={editorMode == "text"}
          onclick={() => (editorMode = "text")}><Braces />Text</Button
        >
        <Button size="sm" variant="outline" onclick={addParamRow}>
          <Plus /> Add parameter
        </Button>
      </span>
    </div>
    <div class="space-y-2 jse-theme-dark">
      <JSONEditor
        onChangeMode={(mode) => {
          if (mode == "tree") {
            args = { json: argsOut };
          } else {
            args = { text: JSON.stringify(argsOut) };
          }
        }}
        mode={editorMode as Mode}
        bind:content={args}
        navigationBar={false}
        mainMenuBar={false}
        onError={(error) => console.log(error)}
      />
    </div>
  </Card.Content>
</Card.Root>
