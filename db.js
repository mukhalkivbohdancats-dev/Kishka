'use strict';
// =====================================================================
// db.js — шар бази даних для ОКРЕМОГО сервісу KishkaBlox (blox_server.js).
// Це ТОЧНА копія шару бази з server.js (Postgres/Neon через DATABASE_URL, інакше тимчасовий SQLite), винесена в окремий файл,
// щоб server.js залишився без змін. Обидва сервіси (Kishka і Kishka-blox) з одним і тим самим DATABASE_URL бачать ОДНУ базу:
// акаунти KishkaBlox, друзі та запити не губляться при переносі гри на новий сервіс.
// =====================================================================
const DATABASE_URL = process.env.DATABASE_URL || '';
const USE_PG = /^postgres(ql)?:\/\//i.test(DATABASE_URL);

// Таблиці та їхні первинні ключі (для INSERT OR REPLACE у Postgres)
const PG_PRIMARY_KEYS = {
    push_tokens: ['email', 'token'],
    gemini_media: ['media_id'],
    contact_removed: ['owner_email', 'contact_email'],
    gemini_caps: ['model_id'],
    media_blobs: ['id']
};

function pgTranslate(sql) {
    let s = String(sql).trim();
    let orIgnore = false;
    let orReplace = false;
    s = s.replace(/^INSERT\s+OR\s+IGNORE\s+INTO/i, () => { orIgnore = true; return 'INSERT INTO'; });
    s = s.replace(/^INSERT\s+OR\s+REPLACE\s+INTO/i, () => { orReplace = true; return 'INSERT INTO'; });
    if (/^ALTER\s+TABLE/i.test(s)) s = s.replace(/ADD\s+COLUMN\s+/i, 'ADD COLUMN IF NOT EXISTS ');
    if (/^CREATE\s+TABLE/i.test(s)) {
        s = s.replace(/\bINTEGER\b/g, 'BIGINT').replace(/\bBLOB\b/g, 'BYTEA');
    }
    if (/^ALTER\s+TABLE/i.test(s)) {
        s = s.replace(/\bINTEGER\b/g, 'BIGINT').replace(/\bBLOB\b/g, 'BYTEA');
    }
    if (orIgnore) {
        s += ' ON CONFLICT DO NOTHING';
    } else if (orReplace) {
        const m = s.match(/^INSERT\s+INTO\s+([a-z_][a-z0-9_]*)\s*\(([^)]*)\)/i);
        if (m) {
            const table = m[1].toLowerCase();
            const cols = m[2].split(',').map(c => c.trim());
            const pk = PG_PRIMARY_KEYS[table] || [cols[0]];
            const rest = cols.filter(c => !pk.includes(c));
            s += ' ON CONFLICT (' + pk.join(', ') + ') DO ' +
                (rest.length ? 'UPDATE SET ' + rest.map(c => c + ' = EXCLUDED.' + c).join(', ') : 'NOTHING');
        }
    }
    let i = 0;
    s = s.replace(/\?/g, () => '$' + (++i));
    return s;
}

function createPgDatabase() {
    const { Pool, types } = require('pg');
    types.setTypeParser(20, (v) => parseInt(v, 10));   // BIGINT -> число (а не рядок)
    types.setTypeParser(1700, (v) => parseFloat(v));

    const pool = new Pool({
        connectionString: DATABASE_URL,
        ssl: /sslmode=disable/i.test(DATABASE_URL) ? false : { rejectUnauthorized: false },
        max: 6,
        idleTimeoutMillis: 20000,
        connectionTimeoutMillis: 30000
    });
    // Neon зупиняє "сплячу" базу: розрив зʼєднання не повинен валити сервер
    pool.on('error', (e) => console.error('Postgres (idle):', e.message));

    let queue = Promise.resolve();
    let serial = false;

    async function query(sql, params) {
        const text = pgTranslate(sql);
        let lastErr = null;
        for (let attempt = 0; attempt < 3; attempt++) {
            try {
                return await pool.query(text, params || []);
            } catch (e) {
                lastErr = e;
                const transient = /terminated|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|timeout|Connection/i.test(e.message || '');
                if (!transient) break;
                await new Promise(r => setTimeout(r, 700 * (attempt + 1)));
            }
        }
        throw lastErr;
    }

    function schedule(task) {
        if (serial) {
            queue = queue.then(task, task);
            return queue;
        }
        return queue.then(task, task);
    }

    function safeCall(cb, ctx, err, arg) {
        if (typeof cb !== 'function') {
            if (err) console.error('DB:', err.message);
            return;
        }
        try {
            cb.call(ctx, err, arg);
        } catch (e) {
            console.error('DB callback:', e && e.message);
        }
    }

    const api = {
        serialize(fn) {
            serial = true;
            try { fn(); } finally { serial = false; }
        },
        run(sql, params, cb) {
            if (typeof params === 'function') { cb = params; params = []; }
            schedule(() => query(sql, params).then(
                (r) => safeCall(cb, { changes: r.rowCount || 0, lastID: 0 }, null),
                (e) => safeCall(cb, {}, e)
            ));
        },
        get(sql, params, cb) {
            if (typeof params === 'function') { cb = params; params = []; }
            schedule(() => query(sql, params).then(
                (r) => safeCall(cb, null, null, r.rows[0]),
                (e) => safeCall(cb, null, e)
            ));
        },
        all(sql, params, cb) {
            if (typeof params === 'function') { cb = params; params = []; }
            schedule(() => query(sql, params).then(
                (r) => safeCall(cb, null, null, r.rows),
                (e) => safeCall(cb, null, e)
            ));
        },
        prepare(sql) {
            const pending = [];
            return {
                run(...args) {
                    let cb = null;
                    if (typeof args[args.length - 1] === 'function') cb = args.pop();
                    pending.push(new Promise((resolve) => {
                        api.run(sql, args, function (err) { if (cb) cb(err); resolve(); });
                    }));
                },
                finalize(cb) {
                    Promise.all(pending).then(() => { if (typeof cb === 'function') cb(); });
                }
            };
        }
    };

    // Перевірка зʼєднання при старті
    query('SELECT 1').then(
        () => console.log('Успішно підключено до Postgres (дані зберігаються постійно).'),
        (e) => console.error('ПОМИЛКА підключення до Postgres:', e.message)
    );
    return api;
}

function createSqliteDatabase() {
    const sqlite3 = require('sqlite3').verbose();
    const file = process.env.SQLITE_PATH || './chat.db';
    const instance = new sqlite3.Database(file, (err) => {
        if (err) console.error('Помилка бази даних:', err.message);
        else console.log('Підключено до SQLite (' + file + ').');
    });
    console.warn('УВАГА: DATABASE_URL не задано. На Render Free диск тимчасовий: акаунти, контакти й історія ЗНИКНУТЬ при перезапуску. Підключіть Postgres (див. інструкцію).');
    return instance;
}


const db = USE_PG ? createPgDatabase() : createSqliteDatabase();

function dbRun(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) { if (err) reject(err); else resolve(this); });
    });
}
function dbAll(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => { if (err) reject(err); else resolve(rows || []); });
    });
}

module.exports = { db, dbRun, dbAll, USE_PG, pgTranslate };
