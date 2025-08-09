import http from "http";
import express from "express";
import { WebSocketServer } from "ws";

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

const HEARTBEAT_MS = (+process.env.HEARTBEAT_SECONDS || 25) * 1000;
const DEMO_INTERVAL_MS = (+process.env.DEMO_INTERVAL_SECONDS || 60) * 1000;

function demoSignal() {
  const pairs = ["EUR/USD","GBP/JPY","USD/JPY","EUR/JPY","GBP/USD"];
  const pair = pairs[Math.floor(Math.random()*pairs.length)];
  const up = Math.random() > 0.5;
  const confidence = 60 + Math.floor(Math.random()*40);
  return {
    type:"signal",
    pair,
    timeframe:"1",
    candlePeriod:"1m",
    direction: up ? "BUY" : "SELL",
    confidence,
    expirySeconds: 180,
    countdownMs: 179000,
    ts: Date.now(),
    reasons: ["EMA5/20 demo","RSI demo","Structure demo","5m harmony"]
  };
}

wss.on("connection", (ws) => {
  ws.isAlive = true;
  ws.on("pong", () => (ws.isAlive = true));
  ws.send(JSON.stringify({type:"hello", engine:"ok"}));
});

setInterval(() => {
  const msg = JSON.stringify(demoSignal());
  wss.clients.forEach((ws) => ws.readyState === 1 && ws.send(msg));
}, DEMO_INTERVAL_MS);

setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false; ws.ping();
  });
}, HEARTBEAT_MS);

app.get("/health", (_req,res)=>res.json({ok:true}));
const PORT = process.env.PORT || 8080;
server.listen(PORT, ()=>console.log("ENGINE listening", PORT));
