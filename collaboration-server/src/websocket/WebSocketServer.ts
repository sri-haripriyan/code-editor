import http from "http";
import url from "url";
import { WebSocketServer as WS_Server, WebSocket } from "ws";
import { verifyToken } from "../auth/jwt";
import { authorizeUserForRoom } from "../middleware/auth";
import { documentManager } from "../documents/DocumentManager";

// Message headers (Yjs protocols wire specification)
const messageSync = 0;
const messageAwareness = 1;

import * as encoding from "lib0/encoding";
import * as decoding from "lib0/decoding";
import * as syncProtocol from "y-protocols/sync";
import * as awarenessProtocol from "y-protocols/awareness";

export const setupWebSocketServer = (server: http.Server) => {
  const wss = new WS_Server({ noServer: true });

  // Handle upgrade handshakes manually to intercept token verification
  server.on("upgrade", async (request, socket, head) => {
    const parsedUrl = url.parse(request.url || "", true);
    const pathname = parsedUrl.pathname || "";

    // Expected path structure: /collaboration/{roomCode}-{filePath}
    const pathParts = pathname.split("/");
    const roomName = pathParts[pathParts.length - 1];

    if (!roomName || !pathname.includes("/collaboration")) {
      socket.write("HTTP/1.1 400 Bad Request\r\n\r\n");
      socket.destroy();
      return;
    }

    const parts = roomName.split("-");
    const roomCode = parts[0].toUpperCase();
    const filePath = parts.slice(1).join("-");

    const token = parsedUrl.query.token as string;

    if (!token) {
      console.log(`[WebSocket] Rejecting connection to room ${roomCode}: Missing JWT token`);
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }

    try {
      // 1. Verify token signature
      const decoded = verifyToken(token);
      const username = decoded.sub;

      // 2. Query Spring Boot API for user room membership checks and roles
      const auth = await authorizeUserForRoom(roomCode, token, username);
      console.log(`[WebSocket] Upgrade authorized for user @${username} (Role: ${auth.role}) in room ${roomCode}`);

      // Complete upgrade
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request, { roomCode, filePath, username, auth });
      });
    } catch (error: any) {
      console.log(`[WebSocket] Connection upgrade rejected: ${error.message}`);
      socket.write(`HTTP/1.1 403 Forbidden\r\nStatus-Message: ${error.message}\r\n\r\n`);
      socket.destroy();
    }
  });

  wss.on("connection", (ws: WebSocket & { isAlive?: boolean; username?: string; auth?: any }, _request: any, context: any) => {
    const { roomCode, filePath, username, auth } = context;

    // Attach identity properties to connection socket
    ws.username = username;
    ws.auth = auth;

    // Register socket reference inside the DocumentManager singleton
    const docSession = documentManager.registerConnection(roomCode, filePath, ws);
    const { doc, awareness } = docSession;

    ws.isAlive = true;
    ws.binaryType = "arraybuffer";

    ws.on("pong", () => {
      ws.isAlive = true;
    });

    const send = (message: Uint8Array) => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(message);
        } catch (e) {
          console.error(`[WebSocket] Failed to send update to user @${username}:`, e);
        }
      }
    };

    // 1. Send Yjs initial SyncStep1 handshake vector to trigger sync
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, messageSync);
    syncProtocol.writeSyncStep1(encoder, doc);
    send(encoding.toUint8Array(encoder));

    // 2. Play back cached awareness details of other users to this socket
    const awarenessStates = awareness.getStates();
    if (awarenessStates.size > 0) {
      const awarenessEncoder = encoding.createEncoder();
      encoding.writeVarUint(awarenessEncoder, messageAwareness);
      const clients = Array.from(awarenessStates.keys()) as number[];
      const awarenessUpdate = awarenessProtocol.encodeAwarenessUpdate(awareness, clients);
      encoding.writeVarUint8Array(awarenessEncoder, awarenessUpdate);
      send(encoding.toUint8Array(awarenessEncoder));
    }

    // Process incoming packets
    ws.on("message", (message: ArrayBuffer) => {
      try {
        const data = new Uint8Array(message);
        const decoder = decoding.createDecoder(data);
        const messageType = decoding.readVarUint(decoder);

        if (messageType === messageSync) {
          const syncType = decoding.peekVarUint(decoder);

          // Enforce read-only locks: block edits from VIEWERS (sync types 1 & 2 are SyncStep2 & SyncUpdate)
          if (auth.isReadOnly && (syncType === 1 || syncType === 2)) {
            console.warn(`[WebSocket] Blocked unauthorized edit update payload from read-only user @${username}`);
            return;
          }

          const encoder = encoding.createEncoder();
          encoding.writeVarUint(encoder, messageSync);
          syncProtocol.readSyncMessage(decoder, encoder, doc, ws);
          if (encoding.length(encoder) > 1) {
            send(encoding.toUint8Array(encoder));
          }

          // Relay update changes to all other sockets sharing this document
          docSession.conns.forEach((client) => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
              client.send(data);
            }
          });

        } else if (messageType === messageAwareness) {
          // Process and relay cursors/presence
          const awarenessUpdate = decoding.readVarUint8Array(decoder);
          awarenessProtocol.applyAwarenessUpdate(awareness, awarenessUpdate, ws);

          docSession.conns.forEach((client) => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
              client.send(data);
            }
          });
        }
      } catch (err: any) {
        console.error(`[WebSocket] Message parsing error for user @${username}:`, err);
      }
    });

    ws.on("close", () => {
      console.log(`[WebSocket] Connection closed: @${username} left room ${roomCode}/${filePath}`);
      documentManager.unregisterConnection(roomCode, filePath, ws);

      // Clean up local awareness state for this user
      // y-protocols/awareness handles this automatically inside applyAwarenessUpdate triggers
    });

    ws.on("error", (err) => {
      console.error(`[WebSocket] Connection error for user @${username}:`, err);
    });
  });

  // Setup background heartbeat checks every 30 seconds
  const interval = setInterval(() => {
    wss.clients.forEach((ws: WebSocket & { isAlive?: boolean }) => {
      if (ws.isAlive === false) {
        console.log("[WebSocket] Terminating stale connection");
        return ws.terminate();
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on("close", () => {
    clearInterval(interval);
  });
};
