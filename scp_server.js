// =====================================================================
// SCP: Laboratory — серверна частина (двері й телепорти). Працює ПОВЕРХ існуючого ігрового сервісу blox_game_server.js:
// кімнату, гравців, нікнейми, оновлення позицій (blox_game_state / blox_game_tick) і вихід із гри веде він, як для Realistic cars.
// Тут лише те, що потрібно лабораторії:
//
//   scp_door_toggle { id }          натиснули зелену кнопку: двері «c<номер>» (камера) або «g<рівень>.<ряд>.<сектор>.<0|1>» (ворота коридору)
//                                   відчиняються / зачиняються. -> { success, id, open } і всім у кімнаті подію scp_door { id, open }
//   scp_teleport { kind:'cell', n } телепорт до камери SCP номер n (термінал «Індекс SCP»); { kind:'lift', level } — ліфт на інший рівень;
//                                   { kind:'spawn' } — у вестибюль. -> { success, x, y, z, ry }
//
// Перевірки (клієнту не довіряємо): гравець має бути в кімнаті scp_laboratory; id дверей існує за правилами scp_world.js; гравець стоїть
// біля кнопки (до 16 студів по горизонталі, до 9 по вертикалі); не частіше ніж раз на 0.25 с (двері) / 0.8 с (телепорт); номер 1..100000.
// Відчинені двері лежать у пам'яті кімнати (room.scpDoors: id -> час відчинення), потрапляють у відповідь на вхід (sharedState у
// blox_game_server.js) і самі зачиняються через 10 хвилин; коли в кімнаті нікого не лишилось — усі двері знову зачинені.
// =====================================================================
'use strict';

const World = require('./blox_game/scp_world.js');

const GAME = 'scp_laboratory';
const REACH_XZ = 16;
const REACH_Y = 9;
const TOGGLE_COOLDOWN_MS = 250;
const TELEPORT_COOLDOWN_MS = 800;
const AUTO_CLOSE_MS = 10 * 60 * 1000;
const MAX_OPEN = 3000;

function createScpLab(opts) {
    const io = opts.io;
    const game = opts.game;                               // результат createBloxGame: { rooms, ... }
    const log = opts.log || console;
    const now = opts.now || Date.now;
    if (!io || !game || !game.rooms) throw new Error('createScpLab: потрібні io і game (createBloxGame)');

    function roomName() { return 'blox:' + GAME; }
    function ack(fn, payload) { if (typeof fn === 'function') { try { fn(payload); } catch (e) { /* клієнт відключився */ } } }

    // гравець цього сокета в кімнаті лабораторії (або null)
    function playerOf(socket) {
        const m = socket && socket.bloxGame;
        if (!m || m.game !== GAME) return null;
        const room = game.rooms.get(GAME);
        const p = room && room.players.get(m.id);
        if (!p || p.socketId !== socket.id) return null;
        return { room, p };
    }
    function doorsOf(room) { if (!room.scpDoors) room.scpDoors = new Map(); return room.scpDoors; }

    // Біля кнопки? Перевіряємо всі кнопки цих дверей (з обох боків стіни)
    function nearButton(p, info) {
        for (const b of info.buttons) {
            const dx = p.x - b.x, dz = p.z - b.z;
            if (dx * dx + dz * dz <= REACH_XZ * REACH_XZ && Math.abs((p.y + 2) - b.y) <= REACH_Y) return true;
        }
        return false;
    }

    function handleToggle(socket, data, done) {
        const c = playerOf(socket);
        if (!c) return ack(done, { success: false, code: 'not_in_game' });
        const t = now();
        if (t - (c.p.scpToggleAt || -1e9) < TOGGLE_COOLDOWN_MS) return ack(done, { success: false, code: 'rate' });
        c.p.scpToggleAt = t;
        const id = data && data.id;
        const info = World.doorInfo(id);
        if (!info) return ack(done, { success: false, code: 'bad_id' });
        if (!nearButton(c.p, info)) return ack(done, { success: false, code: 'too_far' });
        const doors = doorsOf(c.room);
        let open;
        if (doors.has(id)) { doors.delete(id); open = false; }
        else {
            if (doors.size >= MAX_OPEN) {                         // найстарішу відчинену зачиняємо, щоб пам'ять не росла
                const oldest = doors.keys().next().value;
                doors.delete(oldest);
                io.to(roomName()).emit('scp_door', { id: oldest, open: false });
            }
            doors.set(id, t);
            open = true;
        }
        io.to(roomName()).emit('scp_door', { id: id, open: open, by: c.p.id });
        ack(done, { success: true, id: id, open: open });
    }

    function handleTeleport(socket, data, done) {
        const c = playerOf(socket);
        if (!c) return ack(done, { success: false, code: 'not_in_game' });
        const t = now();
        if (t - (c.p.scpTeleportAt || -1e9) < TELEPORT_COOLDOWN_MS) return ack(done, { success: false, code: 'rate' });
        c.p.scpTeleportAt = t;
        const kind = data && data.kind;
        let target = null;
        if (kind === 'cell') {
            const n = Number(data.n);
            if (Number.isInteger(n) && n >= 1 && n <= World.C.TOTAL) target = World.cellFront(n);
            else return ack(done, { success: false, code: 'bad_number' });
        } else if (kind === 'lift') {
            const level = Number(data.level);
            if (!Number.isInteger(level)) return ack(done, { success: false, code: 'bad_level' });
            // ліфти стоять лише у вузлах біля терміналів: гравець має бути у вузлі
            if (World.hubIndexAt(c.p.x) < 0) return ack(done, { success: false, code: 'too_far' });
            target = World.liftTarget(level, c.p.x, c.p.z);
        } else if (kind === 'spawn') {
            target = World.spawnPoint();
        }
        if (!target) return ack(done, { success: false, code: 'bad_target' });
        const r2 = (v) => Math.round(v * 100) / 100;
        const p = c.p;
        p.x = r2(target.x); p.y = r2(target.y); p.z = r2(target.z); p.ry = r2(target.ry); p.a = 0; p.d = 0;
        p.dirty = true;
        p.allowJump = true;                                       // сервер прийме стрибок позиції (інакше відхилив би як «надто швидкий рух»)
        p.lastStateAt = t;
        p.lastMoveAt = t;
        ack(done, { success: true, x: p.x, y: p.y, z: p.z, ry: p.ry, level: target.L });
    }

    // Двері, що відчинені надто довго, зачиняються самі
    const sweep = setInterval(() => {
        const room = game.rooms.get(GAME);
        if (!room || !room.scpDoors || room.scpDoors.size === 0) return;
        const t = now();
        for (const [id, at] of Array.from(room.scpDoors.entries())) {
            if (t - at >= AUTO_CLOSE_MS) {
                room.scpDoors.delete(id);
                io.to(roomName()).emit('scp_door', { id: id, open: false });
            }
        }
    }, 30000);
    if (sweep.unref) sweep.unref();

    function attach(socket) {
        socket.on('scp_door_toggle', (data, done) => { try { handleToggle(socket, data, done); } catch (e) { log.error('[scp] двері: ' + (e && e.message)); ack(done, { success: false, code: 'error' }); } });
        socket.on('scp_teleport', (data, done) => { try { handleTeleport(socket, data, done); } catch (e) { log.error('[scp] телепорт: ' + (e && e.message)); ack(done, { success: false, code: 'error' }); } });
    }

    function shutdown() { clearInterval(sweep); }

    return { attach, shutdown, handleToggle, handleTeleport, GAME };
}

module.exports = { createScpLab, GAME, REACH_XZ, REACH_Y };
