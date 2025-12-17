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
  import { Button } from "$lib/shadcn/ui/button";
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
        if(event.data.success)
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
</script>

<main class="page p-4">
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
  <Card.Root class="border-border rounded-md">
    <Card.Header class="flex">
      <Card.Title
        >Template tree
        <Button
          variant="ghost"
          onclick={() =>
            socket?.send({
              type: "request-template-report",
            })}><RefreshCcw /></Button
        >
      </Card.Title>
    </Card.Header>
    {#if report !== null}
      <Card.Content class="flex flex-row gap-4">
        <TT
          tree={report}
          onNodeClick={(node) => (selectedNode = node)}
          onQueuePush={(node) =>
            renderItems.set(node.localPath.join("/"), node)}
        />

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
    {/if}
  </Card.Root>
  <section class="mt-4">
    <RenderQueue
      items={renderItems}
      onSubmit={(op) =>
        socket?.send({
          type: "render-templates",
          data: op,
        })}
    />
  </section>
</main>
