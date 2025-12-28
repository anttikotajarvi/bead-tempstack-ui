<script lang="ts">
  import { onMount } from "svelte";

  import { connect, getStatus, type SocketWrapper } from "./ws.svelte";

  let socket: SocketWrapper | null = null;

  import _testReport from "./test-report.json";
  import type {
    TTFunctionLog,
    TTLiteralLog,
    TTNode,
    TemplateTreeRep,
  } from "tempstack/types/report";
  import TT from "./lib/template-tree/TT.svelte";
  import NodeViewer from "./lib/template-tree/NodeViewer.svelte";
  import RenderQueue from "./lib/template-tree/RenderQueue.svelte";
  import { SvelteMap } from "svelte/reactivity";
  import type { ServerEvent } from "@shared/types";
  import { Button, Root } from "$lib/shadcn/ui/button";
  import * as Card from "$lib/shadcn/ui/card";
  import { RefreshCcw } from "lucide-svelte";
  import { Badge } from "$lib/shadcn/ui/badge";
  import * as Item from "$lib/shadcn/ui/item";
  let report = $state<TemplateTreeRep | null>(null);
  function onServerEvent(event: ServerEvent) {
    switch (event.type) {
      case "template-report":
        report = event.data;
        selectedNode = report?.tree || null;
        break;
      case "render-complete":
        if (event.data.success)
          socket?.send({
            type: "request-template-report",
          });
        break;
    }
  }
  // Auto-connect on mount; clean up on destroy
  onMount(() => {
    socket = connect();
    socket.onMessage(onServerEvent);
    socket.onOpen(() => {
      socket?.send({
        type: "request-template-report",
      });
    });
    return () => {
      if (socket && socket.ws.readyState === WebSocket.OPEN) {
        socket.disconnect();
      }
    };
  });

  let selectedNode = $state<TTNode | null>(null);

  let renderItems = $state<SvelteMap<string, TTLiteralLog | TTFunctionLog>>(
    new SvelteMap()
  );

  import { ScrollArea } from "$lib/shadcn/ui/scroll-area";
  import Separator from "./lib/shadcn/ui/separator/separator.svelte";
</script>

<header class="header">
  <Item.Root>
    <Item.Header class="flex flex-row">
      <Badge variant="info">
        <span
          id="connection-led"
          aria-hidden="true"
          style="
      display:inline-block;
      width:10px;
      height:10px;
      border-radius:50%;
      margin-right:8px;
      vertical-align:middle;
      background: {getStatus() === 'connected' ? 'limegreen' : 'crimson'};
      box-shadow: 0 0 8px {getStatus() === 'connected'
            ? 'rgba(50,205,50,0.75)'
            : 'rgba(220,20,60,0.75)'};
      transition: box-shadow 160ms, background 160ms;
      "
        ></span>
        {getStatus()}
      </Badge>
      <Item.Title>bead-tempstack-ui</Item.Title>
      {#if getStatus() === "connected"}
        <Button size="sm" variant="ghost" onclick={() => socket?.disconnect()}
          >Disconnect</Button
        >
      {:else if getStatus() === "connecting"}
        <span class="ml-2 text-sm text-muted-foreground">
          Connecting to server...
        </span>
      {:else}
        <Button
          variant="ghost"
          size="sm"
          onclick={() => {
            socket = connect();
          }}>Connect</Button
        >
      {/if}
    </Item.Header>
  </Item.Root>
</header>
<main class="page p-4 pt-0">
  <div class="h-full flex items-start gap-4">
    <!-- Left: tree + queue (wrap if no room) -->
    <div class="h-full flex flex-wrap items-start gap-4 flex-1 min-w-0">
      <!-- Template tree (scrolls) -->
      <Card.Root
        class="h-full border-border rounded-md flex flex-col w-fit min-w-60 bg-sidebar pb-0"
      >
        <Card.Header>
          <Card.Title class="flex items-center gap-2">
            <span>Template tree</span>
            <Button
              class="h-[16px]"
              variant="ghost"
              onclick={() => socket?.send({ type: "request-template-report" })}
            >
              <RefreshCcw />
            </Button>
          </Card.Title>
          <p class="text-xs text-muted-foreground">
            {report?.cfg.templateDir ?? "no report loaded"}
          </p>
        </Card.Header>

        {#if report !== null}
          <Card.Content class="p-0 flex-1 min-h-0 w-full">
            <Separator orientation="horizontal" />
            <ScrollArea class="h-full w-fit max-w-[70vw] pr-4">
              <TT
                tree={report}
                bind:selectedNode
                onQueuePush={(node) =>
                  renderItems.set(node.localPath.join("/"), node)}
              />
            </ScrollArea>
          </Card.Content>
        {/if}
      </Card.Root>
      <!-- Node viewer -->
      <Card.Root class="border-border rounded-md w-fittop-4 self-start">
        <Card.Content class="w-fit">
          {#if selectedNode}
            <NodeViewer
              node={selectedNode}
              onQueuePush={() =>
                renderItems.set(
                  selectedNode!.localPath.join("/"),
                  selectedNode as TTLiteralLog | TTFunctionLog
                )}
            />
          {/if}
        </Card.Content>
      </Card.Root>
      <!-- Render queue -->
      <Card.Root class="border-border rounded-md p-4">
        <RenderQueue
          items={renderItems}
          onSubmit={(op) =>
            socket?.send({ type: "render-templates", data: op })}
          select={(itemName) => {
            const item = renderItems.get(itemName);
            if (item) selectedNode = item;
          }}
        />
      </Card.Root>
    </div>
  </div>
</main>

<style>
  :root {
    --header-height: 66px;
  }
  .header {
    height: var(--header-height);
  }
  .page {
    height: calc(100vh - var(--header-height));
  }
</style>
