import { WebSocketServer, type WebSocket } from 'ws';
import  { ClientCmd, ServerEvent } from "../../shared/types";
const wss = new WebSocketServer({ port: 4175 });




function onCommand(cmd: ClientCmd, send: (event: ServerEvent) => void) {

  console.log(cmd)
}

const sendBinder = (ws: WebSocket) => (event: ServerEvent) => {
  ws.send(JSON.stringify(event));
}
wss.on('connection', (socket) => {
  console.log('client connected');

  socket.on('message', (data) => {
    try {
      const obj = JSON.parse(data.toString());
      onCommand(obj, sendBinder(socket));
    } catch (err) {
      console.error('invalid message from client:', data.toString());
    }
  });
});

console.log('WS server on ws://localhost:4175');
