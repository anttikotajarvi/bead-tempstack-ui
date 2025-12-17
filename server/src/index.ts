import { WebSocketServer, type WebSocket } from 'ws';
import type { ClientCmd, ServerEvent } from "../../shared/types.js";
import { buildTemplateTree, render } from 'tempstack';
const wss = new WebSocketServer({ port: 4175 });
import rc from 'rc';
import fs from 'fs';

import { initConfig, getConfig } from 'tempstack';
const rcConfig = rc("tempstack"); // Overrides from .tempstackrc etc.
initConfig(rcConfig as any);

import * as path from 'path';
import { safeFilename } from './util.js';
function onCommand(cmd: ClientCmd, send: (event: ServerEvent) => void) {
  switch (cmd.type) {
    case "request-template-report":
      send({
        type: "template-report",
        data: buildTemplateTree(getConfig())
      })
      break;
    case "render-templates":
      try {
        const obj = render(cmd.data.templates, cmd.data.arguments);
        send({
          type: "render-complete",
          data: {
            name: cmd.data.name,
            success: true,
            output: obj,
          }
        });
        {
          // For debugging: write output to disk
          const cfg = getConfig();
          const rootDir = getConfig().templateDir;
          const outDir = path.join(rootDir, '.out');

          if (!fs.existsSync(outDir)) {
            fs.mkdirSync(outDir);
          }

          const filename = safeFilename(cmd.data.name || 'output');
          const outDirFinal = path.join(outDir, filename + cfg.LITERAL_EXT);

          fs.writeFileSync(outDirFinal, JSON.stringify(obj, null, 2), 'utf-8');
          console.log(`[RENDER-COMPLETE] Wrote ${cmd.data.name} output to ${outDirFinal}`);
        }
      } catch (error) {
        console.error('render error:', error);
        send({
          type: "render-complete",
          data: {
            name: cmd.data.name,
            success: false,
            output: null,
          }
        });
        return;
      }
    break;
  }
}

const sendBinder = (ws: WebSocket) => (event: ServerEvent) => {
  ws.send(JSON.stringify(event));
}
wss.on('connection', (socket) => {
  console.log('client connected');

  socket.on('message', (data) => {
    try {
      console.log('received message from client:', data.toString());
      const obj = JSON.parse(data.toString());
      onCommand(obj, sendBinder(socket));
    } catch (err) {
      console.error('invalid message from client:', data.toString(), err);
    }
  });
});

console.log('WS server on ws://localhost:4175');
