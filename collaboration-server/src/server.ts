import express from "express";
import http from "http";
import { config } from "./config";
import { setupWebSocketServer } from "./websocket/WebSocketServer";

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

const server = http.createServer(app);

// Mount the binary collaboration WebSocket handlers on top of HTTP upgrades
setupWebSocketServer(server);

server.listen(config.port, () => {
  console.log(`[Server] Collaboration Service started and listening on port ${config.port}`);
  console.log(`[Server] Spring Boot URL endpoint bound to: ${config.springBootApiUrl}`);
});
