'use strict';
// web/server-pool.js: основний сервер отримує час на «прокидання», потім — перехід на запасний із servers.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function load(fetchImpl) {
    const store = {};
    const sandbox = {
        window: {}, console, setTimeout, clearTimeout, Date, Promise, JSON, Math, Array, Object, String, Number, RegExp,
        AbortController, fetch: fetchImpl,
        sessionStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }
    };
    sandbox.self = sandbox.window;
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'web', 'server-pool.js'), 'utf8'), sandbox);
    return { KS: sandbox.window.KishkaServers, store };
}
const json = (o) => ({ ok: true, json: () => Promise.resolve(o) });
const ok = () => ({ ok: true });

test('один сервер у списку: без перевірок, одразу він', async () => {
    let probes = 0;
    const { KS } = load((url) => { if (/servers\.json/.test(url)) return Promise.resolve(json({ main: ['https://a.example'] })); probes++; return Promise.resolve(ok()); });
    const r = await KS.resolve({ file: 'servers.json' });
    assert.equal(r.base, 'https://a.example'); assert.equal(r.backup, false); assert.equal(probes, 0);
});

test('основний відповідає — працюємо з ним, запасний не чіпаємо', async () => {
    const seen = [];
    const { KS } = load((url) => { if (/servers\.json/.test(url)) return Promise.resolve(json({ main: ['https://a.example', 'https://b.example/'] })); seen.push(url); return Promise.resolve(ok()); });
    const r = await KS.resolve({ file: 'servers.json' });
    assert.equal(r.base, 'https://a.example'); assert.equal(r.backup, false);
    assert.deepEqual(seen, ['https://a.example/health']);
});

test('основний не стартує за відведений час — береться перший запасний, що відповідає; вибір запам\'ятовується', async () => {
    const seen = [];
    const { KS, store } = load((url) => {
        if (/servers\.json/.test(url)) return Promise.resolve(json({ main: ['https://a.example', 'https://dead.example', 'https://b.example'] }));
        seen.push(url);
        if (/a\.example|dead\.example/.test(url)) return Promise.reject(new Error('down'));
        return Promise.resolve(ok());
    });
    const waits = [];
    const r = await KS.resolve({ file: 'servers.json', wakeLimitMs: 600, onWait: (s) => waits.push(s) });
    assert.equal(r.base, 'https://b.example'); assert.equal(r.backup, true);
    assert.ok(waits.length >= 1, 'показано очікування');
    assert.ok(seen.filter((u) => /a\.example/.test(u)).length >= 2, 'основний перевірявся кілька разів');
    assert.ok(JSON.parse(store['kishka.web.server']).base === 'https://b.example');
    // наступне відкриття: спершу пробуємо запам'ятований запасний
    const seen2 = [];
    const again = load((url) => { if (/servers\.json/.test(url)) return Promise.resolve(json({ main: ['https://a.example', 'https://dead.example', 'https://b.example'] })); seen2.push(url); return Promise.resolve(ok()); });
    again.store['kishka.web.server'] = store['kishka.web.server'];
    const r2 = await again.KS.resolve({ file: 'servers.json', wakeLimitMs: 600 });
    assert.equal(r2.base, 'https://b.example'); assert.deepEqual(seen2, ['https://b.example/health']);
});

test('servers.json недоступний — береться запасний список зі сторінки; нічого не відповіло — лишаємось на основному', async () => {
    const { KS } = load((url) => /servers\.json/.test(url) ? Promise.reject(new Error('404')) : Promise.reject(new Error('down')));
    const r = await KS.resolve({ file: 'servers.json', fallback: ['https://only.example'] });
    assert.equal(r.base, 'https://only.example');
    const { KS: KS2 } = load((url) => /servers\.json/.test(url) ? Promise.resolve(json({ main: ['https://a.example', 'https://b.example'] })) : Promise.reject(new Error('down')));
    const r2 = await KS2.resolve({ file: 'servers.json', wakeLimitMs: 300 });
    assert.equal(r2.base, 'https://a.example'); assert.equal(r2.backup, false);
});

test('адреси очищаються: лише https, без слеша в кінці, без повторів, не більше шести', () => {
    const { KS } = load(() => Promise.reject(new Error('x')));
    assert.deepEqual(Array.from(KS.clean(['https://a.example/', 'http://insecure.example', 'ftp://x', 'https://a.example', '', null, 'https://b.example//'])), ['https://a.example', 'https://b.example']);   // масив із іншого контексту vm — тому Array.from
    assert.equal(KS.clean(['https://1.x', 'https://2.x', 'https://3.x', 'https://4.x', 'https://5.x', 'https://6.x', 'https://7.x']).length, 6);
});

test('servers.json у репозиторії коректний: перший основний — Render, дзвінки — wss://', () => {
    const j = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'servers.json'), 'utf8'));
    assert.ok(j.main[0].startsWith('https://kishka.onrender.com'));
    assert.ok(j.call.every((u) => u.startsWith('wss://')) && j.main.every((u) => u.startsWith('https://')));
});
