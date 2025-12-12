<script lang="ts">
  import { onMount } from 'svelte';

  import { connect, getStatus, type SocketWrapper } from './ws.svelte';

  let socket: SocketWrapper | null = null;

  // Auto-connect on mount; clean up on destroy
  onMount(() => {
    socket = connect();
    return () => {
      if (socket && socket.ws.readyState === WebSocket.OPEN) {
        socket.disconnect();
      }
    };
  });
</script>

<main class="page">
  <header class="header">
    <h1>bead-tempstack-ui</h1>
    <p class="subtitle">WebSocket smoke test</p>
  </header>

  <section class="status">
    <span>Status:</span>
    <span class={`badge ${getStatus()}`}>{getStatus()}</span>

    <button onclick={() => {
      socket = connect();
    }} disabled={getStatus() === 'connected' || getStatus() === 'connecting'}>
      Connect
    </button>
    <button onclick={() => socket?.disconnect()} disabled={getStatus() !== 'connected'}>
      Disconnect
    </button>
  </section>


  <section class="log">
    <h2>Log</h2>

  </section>
</main>
