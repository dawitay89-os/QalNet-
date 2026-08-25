/**
 * neon-proxy.js
 *
 * Bridges local TCP (port 5433) to Neon PostgreSQL via WebSocket (port 443).
 * University firewalls block port 5432 but allow 443 (HTTPS/WSS).
 *
 * Usage:
 *   node scripts/neon-proxy.js
 *   Then set DATABASE_URL to: postgresql://...@localhost:5433/neondb?sslmode=disable
 */

const net = require('node:net');
const { WebSocket } = require('ws');

const LOCAL_PORT = parseInt(process.env.PROXY_PORT || '5433', 10);
const NEON_HOST = process.env.NEON_HOST || 'ep-solitary-mouse-awewjpdb-pooler.c-12.us-east-1.aws.neon.tech';
const WS_PORT = 443;

let connId = 0;

const server = net.createServer((client) => {
    const id = ++connId;
    console.log(`[#${id}] TCP client connected from ${client.remoteAddress}`);

    const wsUrl = `wss://${NEON_HOST}:${WS_PORT}/`;
    const ws = new WebSocket(wsUrl, {
        perMessageDeflate: false,
        headers: { 'sec-websocket-protocol': 'pg' },
    });

    const buf = [];

    ws.on('open', () => {
        console.log(`[#${id}] WebSocket opened → ${NEON_HOST}`);
        for (const chunk of buf) ws.send(chunk);
        buf.length = 0;
    });

    ws.on('message', (msg) => {
        if (!client.destroyed) client.write(msg);
    });

    ws.on('close', (code) => {
        console.log(`[#${id}] WebSocket closed (${code})`);
        client.destroy();
    });

    ws.on('error', (err) => {
        console.error(`[#${id}] WS error: ${err.message}`);
        client.destroy();
    });

    client.on('data', (data) => {
        if (ws.readyState === WebSocket.OPEN) ws.send(data);
        else buf.push(data);
    });

    client.on('close', () => { if (ws.readyState <= WebSocket.OPEN) ws.close(); });
    client.on('error', (err) => {
        console.error(`[#${id}] TCP error: ${err.message}`);
        ws.close();
    });
});

server.listen(LOCAL_PORT, '127.0.0.1', () => {
    console.log(`[neon-proxy] 127.0.0.1:${LOCAL_PORT} → wss://${NEON_HOST}:${WS_PORT}/`);
});
