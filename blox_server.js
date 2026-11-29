'use strict';
// =====================================================================
// blox_server.js — ОКРЕМИЙ сервіс KishkaBlox (на Render — веб-сервіс «Kishka-blox»).
//
// Що це: тільки частина KishkaBlox з основного сервера — акаунти й друзі (kishkablox.js), гра Realistic cars із кімнатою на всіх гравців
// (blox_game_server.js: гравці, машини, чат, кодові двері, ядерна подія), роздача файлів гри (/blox/manifest.json, /blox/files/...).
// Чати Kishka, дзвінки, Gemini і ChatGPT лишаються на основному сервері (server.js) — цей сервіс про них нічого не знає.
//
// Запуск:   Start Command = node blox_server.js      (Build Command = npm install)
// Потрібні змінні середовища: DATABASE_URL — ТА САМА адреса Neon, що й в основного сервера (щоб акаунти KishkaBlox були спільні).
// Застосунок і веб-версія підключаються до цього сервісу за адресою з Bloxnet.kt (BLOX_SERVER_URL) та blox-config.js.
// =====================================================================
const express = require('express');
const http = require('http');
const https = require('https');
const { Server } = require('socket.io');

const { db, dbRun, dbAll, USE_PG } = require('./db.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
    maxHttpBufferSize: 1e6,
    pingInterval: 12000,
    pingTimeout: 30000
});

// Веб-версія гри (https://*.github.io) звертається до /blox/manifest.json і /blox/files/*: дозволяємо будь-який сайт читати їх
app.use((req, res, next) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
});

app.get('/', (req, res) => { res.send('Kishka-blox server is active and running!'); });
app.get('/health', (req, res) => {
    res.json({ ok: true, service: 'kishka-blox', time: Date.now(), database: USE_PG ? 'postgres' : 'sqlite' });
});

// Сокет «називається» поштою акаунта Kishka (так само, як на основному сервері): гру й друзів KishkaBlox прив'язано до акаунта Kishka
io.on('connection', (socket) => {
    socket.on('error', () => {});
    socket.on('identify', (data) => {
        const email = ((data && data.email) || '').toString().trim().toLowerCase();
        if (!email || email.length > 200) return;
        socket.userEmail = email;
        socket.join(email);
    });
    // Для сумісності: застосунок інколи називає сокет цією подією
    socket.on('register_or_update_user', (data) => {
        const email = ((data && data.email) || '').toString().trim().toLowerCase();
        if (!email || email.length > 200) return;
        socket.userEmail = email;
        socket.join(email);
    });
});

let blox = null;
try {
    const initKishkaBlox = require('./kishkablox.js');
    blox = initKishkaBlox({ io, app, db, dbRun, dbAll });
    console.log('KishkaBlox запущено (окремий сервіс Kishka-blox).');
} catch (e) {
    console.error('KishkaBlox не запустився:', e && e.stack || e);
}

// Render Free «присипляє» сервіс після 15 хв без запитів: сервіс сам звертається до себе
(function keepAlive() {
    const url = process.env.RENDER_EXTERNAL_URL;
    if (!url || process.env.KEEP_ALIVE === '0') return;
    const t = setInterval(() => {
        try { https.get(url.replace(/\/$/, '') + '/health', (res) => res.resume()).on('error', () => {}); } catch (e) { /* ignore */ }
    }, 10 * 60 * 1000);
    if (t.unref) t.unref();
})();

const PORT = process.env.PORT || 3000;
if (require.main === module) {
    server.listen(PORT, () => console.log('Kishka-blox слухає порт ' + PORT));
    const stop = () => { try { server.close(); } catch (e) { /* ignore */ } setTimeout(() => process.exit(0), 500).unref(); };
    process.on('SIGTERM', stop);
    process.on('SIGINT', stop);
}

module.exports = { app, server, io };
