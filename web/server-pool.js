// Вибір сервера для сайту (месенджер і гра) з переходом на ЗАПАСНИЙ сервер. Те саме правило, що й у застосунку (ServerPool.kt):
//   основний сервер (Render) отримує до 5 хвилин, щоб «прокинутись»; якщо за 5 хвилин не відповів — береться наступний із servers.json.
// Список серверів лежить у servers.json на самому сайті (його збирає web/build-site.js із servers.json у корені репозиторію Kishka).
// Вибраний запасний сервер запам'ятовується на 30 хвилин у цій вкладці; через 30 хвилин знову пробується основний.
(function () {
    'use strict';
    var WAKE_LIMIT_MS = 5 * 60 * 1000;
    var PROBE_TIMEOUT_MS = 9000;
    var STICKY_MS = 30 * 60 * 1000;
    var KEY = 'kishka.web.server';

    function clean(list) {
        var out = [];
        for (var i = 0; i < (list || []).length; i++) {
            var s = String(list[i] || '').trim().replace(/\/+$/, '');
            if (/^https:\/\/[^\s/]+/i.test(s) && out.indexOf(s) < 0) out.push(s);
            if (out.length >= 6) break;
        }
        return out;
    }

    // true — сервер відповів на /health; false — ні (таймаут, помилка мережі, не 2xx)
    function probe(base) {
        return new Promise(function (resolve) {
            var done = false, ctl = (typeof AbortController === 'function') ? new AbortController() : null;
            var t = setTimeout(function () { if (!done) { done = true; if (ctl) ctl.abort(); resolve(false); } }, PROBE_TIMEOUT_MS);
            try {
                fetch(base + '/health', { cache: 'no-store', signal: ctl ? ctl.signal : undefined }).then(function (r) {
                    if (done) return; done = true; clearTimeout(t); resolve(!!r.ok);
                }).catch(function () { if (done) return; done = true; clearTimeout(t); resolve(false); });
            } catch (e) { if (!done) { done = true; clearTimeout(t); resolve(false); } }
        });
    }
    function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

    function loadList(file, fallback) {
        return new Promise(function (resolve) {
            try {
                fetch(file + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('x'); return r.json(); }).then(function (j) {
                    var l = clean(j && j.main); resolve(l.length ? l : clean(fallback));
                }).catch(function () { resolve(clean(fallback)); });
            } catch (e) { resolve(clean(fallback)); }
        });
    }
    function readSticky(list) {
        try {
            var s = JSON.parse(sessionStorage.getItem(KEY) || 'null');
            if (s && list.indexOf(s.base) > 0 && Date.now() - s.t < STICKY_MS) return s.base;     // лише запасний (не перший у списку) і свіжий вибір
        } catch (e) { /* ignore */ }
        return null;
    }
    function writeSticky(base) { try { sessionStorage.setItem(KEY, JSON.stringify({ base: base, t: Date.now() })); } catch (e) { /* ignore */ } }

    // resolve({ file: 'servers.json', fallback: ['https://kishka.onrender.com'], onWait: function (secondsWaited) {}, wakeLimitMs: 300000 }) -> Promise<{ base, list, backup }>
    function resolve(opts) {
        opts = opts || {};
        var fallback = clean(opts.fallback && opts.fallback.length ? opts.fallback : ['https://kishka.onrender.com']);
        return loadList(opts.file || 'servers.json', fallback).then(function (list) {
            var primary = list[0], started = Date.now(), wakeLimit = opts.wakeLimitMs || WAKE_LIMIT_MS;
            var sticky = readSticky(list);
            function tryBackups() {
                var chain = Promise.resolve(null);
                list.slice(1).forEach(function (b) {
                    chain = chain.then(function (found) { if (found) return found; return probe(b).then(function (ok) { return ok ? b : null; }); });
                });
                return chain.then(function (found) {
                    if (found) { writeSticky(found); return { base: found, list: list, backup: true }; }
                    return { base: primary, list: list, backup: false };           // жоден не відповів: лишаємось на основному (сокет сам перепідключатиметься)
                });
            }
            function waitPrimary() {
                return probe(primary).then(function (ok) {
                    if (ok) return { base: primary, list: list, backup: false };
                    var waited = Date.now() - started;
                    if (opts.onWait) { try { opts.onWait(Math.round(waited / 1000)); } catch (e) { /* ignore */ } }
                    if (waited >= wakeLimit) return tryBackups();
                    return sleep(2500).then(waitPrimary);
                });
            }
            if (list.length < 2) return { base: primary, list: list, backup: false };     // запасних немає — як раніше: просто працюємо з основним
            if (sticky) return probe(sticky).then(function (ok) { return ok ? { base: sticky, list: list, backup: true } : waitPrimary(); });
            return waitPrimary();
        });
    }

    window.KishkaServers = { resolve: resolve, probe: probe, clean: clean, WAKE_LIMIT_MS: WAKE_LIMIT_MS };
}());
