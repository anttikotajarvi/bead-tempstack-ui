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
  const testReport = _testReport as TemplateTreeRep;

  // Auto-connect on mount; clean up on destroy
  onMount(() => {
    socket = connect();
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
  <header class="header">
    <h1>bead-tempstack-ui</h1>
    <p class="subtitle">WebSocket smoke test</p>
  </header>

  <section class="status">
    <span>Status:</span>
    <span class={`badge ${getStatus()}`}>{getStatus()}</span>

    <button
      onclick={() => {
        socket = connect();
      }}
      disabled={getStatus() === "connected" || getStatus() === "connecting"}
    >
      Connect
    </button>
    <button
      onclick={() => socket?.disconnect()}
      disabled={getStatus() !== "connected"}
    >
      Disconnect
    </button>
  </section>

  <section class="rounded-md border border-border flex p-4 mt-4 gap-4">
    <TT
      tree={testReport}
      onNodeClick={(node) => (selectedNode = node)}
      onQueuePush={(node) => renderItems.set(node.localPath.join("/"), node)}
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
  </section>
  <section class="mt-4">
    <RenderQueue
      items={renderItems}
      onSubmit={(op) => socket?.send({
        type: "render-templates",
        data: op,
      })}
    />
  </section>
</main>
