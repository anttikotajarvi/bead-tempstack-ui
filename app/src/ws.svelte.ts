import type { ClientCmd, ServerEvent } from '@shared/types';

const WS_URL = 'ws://localhost:4175';

type Status = 'disconnected' | 'connecting' | 'connected';

let socket: WebSocket | null = null;
let wrapper: SocketWrapper | null = null;

let status = $state<Status>('disconnected');
export function getStatus() {
  return status;
}

type OpenHandler = () => void;
type CloseHandler = (code: number) => void;
type ErrorHandler = (event: Event) => void;
type MessageHandler = (event: ServerEvent) => void;

export type SocketWrapper = {
  onOpen: (handler: OpenHandler) => void;
  onMessage: (handler: MessageHandler) => void;
  onClose: (handler: CloseHandler) => void;
  onError: (handler: ErrorHandler) => void;
  send: (cmd: ClientCmd) => void;
  disconnect: () => void;
  ws: WebSocket;
};

// single current handlers (thin wrapper, last wins)
let openHandler: OpenHandler | null = null;
let closeHandler: CloseHandler | null = null;
let errorHandler: ErrorHandler | null = null;
let messageHandler: MessageHandler | null = null;

export function connect(): SocketWrapper {
  // Reuse existing wrapper if already connecting/connected
  if (
    socket &&
    wrapper &&
    (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
  ) {
    return wrapper;
  }

  status = 'connecting';

  const ws = new WebSocket(WS_URL);
  socket = ws;

  ws.onopen = () => {
    status = 'connected';
    openHandler?.();
  };

  ws.onclose = (event) => {
    status = 'disconnected';
    socket = null;
    closeHandler?.(event.code);
  };

  ws.onerror = (event) => {
    errorHandler?.(event);
  };

  ws.onmessage = (event) => {
    if (typeof event.data !== 'string') {
      return;
    }

    let parsed: ServerEvent;
    try {
      parsed = JSON.parse(event.data) as ServerEvent;
    } catch {
      // malformed payload from server, ignore
      return;
    }

    messageHandler?.(parsed);
  };

  wrapper = {
    onOpen: (handler) => {
      openHandler = handler;
    },
    onClose: (handler) => {
      closeHandler = handler;
    },
    onError: (handler) => {
      errorHandler = handler;
    },
    onMessage: (handler) => {
      messageHandler = handler;
    },
    send: (cmd: ClientCmd) => {
      if (!socket || socket.readyState !== WebSocket.OPEN) {
        return;
      }
      socket.send(JSON.stringify(cmd));
    },
    disconnect: () => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
    },
    ws: ws
  };

  return wrapper;
}

