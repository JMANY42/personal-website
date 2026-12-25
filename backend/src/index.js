// server/index.js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import http from 'http';
import { WebSocketServer } from 'ws';
import healthRoutes from './routes/healthRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import slideRoutes from './routes/slideRoutes.js';
import downloadRoutes from './routes/downloadRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import canvasRoutes from './routes/canvasRoutes.js';
import momRoutes from './routes/momRoutes.js';
dotenv.config();

const app = express();

app.use(express.json());
app.use(cors());

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Broadcast helper
function broadcast(data) {
  const message = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === client.OPEN) {
      client.send(message);
    }
  });
}

// send websocket ping every 30 seconds to keep connection alive
wss.on('connection', (ws) => {
  console.log('Client connected, total:', wss.clients.size);

  const pingInterval = setInterval(() => {
    if (ws.readyState === ws.OPEN) {
      ws.ping();
    }
  }, 30000);

  ws.on('close', (code, reason) => {
    console.log('Client disconnected, code:', code, 'reason:', reason.toString(), 'total:', wss.clients.size);
    clearInterval(pingInterval);
  });
});

const PORT = process.env.PORT || 5000;


console.log('running server.js');


app.use("/api/health", healthRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/slides", slideRoutes);
app.use("/api/downloads",downloadRoutes);
app.use("/api/contact",contactRoutes);
app.use("/api/canvas", canvasRoutes(broadcast));
app.use("/api/mom", momRoutes);

server.listen(parseInt(PORT, 10), () => {
  console.log('Server running at ',PORT, '/');
});