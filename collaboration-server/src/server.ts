import express from "express";
import http from "http";
import { config } from "./config";
import { setupWebSocketServer } from "./websocket/WebSocketServer";
import { documentManager } from "./documents/DocumentManager";

const app = express();

// Simple JSON request body parsers
app.use(express.json());

// Server health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "UP",
    service: "collaboration-server",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// Route to handle real-time role changes from Spring Boot REST API
app.post("/rooms/:roomCode/members/:username/role", (req: any, res: any) => {
  const secret = req.headers["x-internal-secret"];
  if (secret !== config.jwtSecret) {
    return res.status(403).json({ success: false, message: "Forbidden: Invalid internal secret key" });
  }

  const { roomCode, username } = req.params;
  const role = req.query.role as string;

  if (!roomCode || !username || !role) {
    return res.status(400).json({ success: false, message: "Missing required parameters" });
  }

  const isReadOnly = role.trim().toUpperCase() === "VIEWER";
  documentManager.updateMemberPermission(roomCode, username, isReadOnly, role.trim().toUpperCase());

  return res.json({ success: true, message: "Member permissions updated and broadcasted successfully" });
});

const server = http.createServer(app);

// Mount the binary collaboration WebSocket handlers on top of HTTP upgrades
setupWebSocketServer(server);

server.listen(config.port, () => {
  console.log(`[Server] Collaboration Service started and listening on port ${config.port}`);
  console.log(`[Server] Spring Boot URL endpoint bound to: ${config.springBootApiUrl}`);
});
