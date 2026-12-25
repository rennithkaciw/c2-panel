const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server, path: '/ws' });

const clients = new Map();
const logs = [];

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/clients', (req, res) =>
res.json([...clients.keys()].map(id => ({ id })))
);

app.get('/api/logs', (req, res) => res.json(logs.slice(-500)));

app.post('/api/cmd', (req, res) => {
const { id, cmd } = req.body;
const ws = clients.get(id);
if (!ws) return res.status(404).json({ error: 'offline' });
ws.send(cmd);
res.json({ ok: true });
});

wss.on('connection', ws => {
let id = null;
ws.on('message', msg => {
const raw = msg.toString();
logs.push({ ts: Date.now(), id, raw });
try {
const j = JSON.parse(raw);
if (j.id && !id) {
id = j.id;
clients.set(id, ws);
}
} catch (_) {}
});
ws.on('close', () => {
if (id) clients.delete(id);
});
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => console.log('C2 on', PORT));
