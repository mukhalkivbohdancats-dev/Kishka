'use strict';
// SCP: Laboratory — серверна частина (scp_server.js): двері з кнопками й телепорти, перевірки відстані й частоти.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createScpLab } = require('../scp_server.js');
const W = require('../blox_game/scp_world.js');

function setup() {
    const emitted = [];
    const io = { to: (room) => ({ emit: (ev, data) => emitted.push({ room, ev, data }) }) };
    const rooms = new Map();
    const room = { players: new Map(), scpDoors: undefined };
    rooms.set('scp_laboratory', room);
    let t = 1000000;
    const scp = createScpLab({ io, game: { rooms }, now: () => t, log: { error() {}, log() {}, warn() {} } });
    function player(id, x, y, z) {
        const p = { id, socketId: 's' + id, x, y, z, ry: 0, a: 0, d: 0 };
        room.players.set(id, p);
        return { id: 's' + id, bloxGame: { game: 'scp_laboratory', id }, p };
    }
    return { scp, io, emitted, room, player, advance: (ms) => { t += ms; } };
}
const call = (fn, socket, data) => { let res; fn(socket, data, (r) => { res = r; }); return res; };

test('кнопка поруч — двері відчиняються, повторне натискання зачиняє, усім у кімнаті приходить подія', () => {
    const S = setup();
    const d = W.cellDoor(12345), b = d.buttons[0];
    const sock = S.player(1, b.x, d.y, b.z + (b.nz || 0) * 2);
    let r = call(S.scp.handleToggle, sock, { id: 'c12345' });
    assert.deepEqual(r, { success: true, id: 'c12345', open: true });
    assert.ok(S.room.scpDoors.has('c12345'));
    assert.deepEqual(S.emitted.pop(), { room: 'blox:scp_laboratory', ev: 'scp_door', data: { id: 'c12345', open: true, by: 1 } });
    S.advance(400);
    r = call(S.scp.handleToggle, sock, { id: 'c12345' });
    assert.deepEqual(r, { success: true, id: 'c12345', open: false });
    assert.equal(S.room.scpDoors.size, 0);
});

test('далеко від кнопки, невідомий id, надто часто, не в грі — відмова', () => {
    const S = setup();
    const d = W.cellDoor(500), b = d.buttons[0];
    const far = S.player(2, b.x + 60, d.y, b.z);
    assert.equal(call(S.scp.handleToggle, far, { id: 'c500' }).code, 'too_far');
    const near = S.player(3, b.x, d.y, b.z);
    assert.equal(call(S.scp.handleToggle, near, { id: 'c999999' }).code, 'bad_id');
    S.advance(400);
    assert.equal(call(S.scp.handleToggle, near, { id: 'c500' }).success, true);
    assert.equal(call(S.scp.handleToggle, near, { id: 'c500' }).code, 'rate');
    S.advance(400);
    const otherFloor = S.player(4, b.x, d.y + 40, b.z);              // стоїть на іншому поверсі
    assert.equal(call(S.scp.handleToggle, otherFloor, { id: 'c500' }).code, 'too_far');
    const nobody = { id: 'sX', bloxGame: null };
    assert.equal(call(S.scp.handleToggle, nobody, { id: 'c500' }).code, 'not_in_game');
    const wrongGame = { id: 's2', bloxGame: { game: 'realistic_cars', id: 2 } };
    assert.equal(call(S.scp.handleToggle, wrongGame, { id: 'c500' }).code, 'not_in_game');
    S.advance(400);
    assert.equal(call(S.scp.handleToggle, near, null).code, 'bad_id');         // порожній запит не валить сервер
});

test('ворота коридору мають кнопки з обох боків', () => {
    const S = setup();
    const g = W.gateDoor(2, 7, 3, 0);
    const outside = S.player(5, g.buttons[0].x, g.y, g.buttons[0].z);
    assert.equal(call(S.scp.handleToggle, outside, { id: g.id }).open, true);
    S.advance(400);
    const inside = S.player(6, g.buttons[1].x, g.y, g.buttons[1].z);
    assert.equal(call(S.scp.handleToggle, inside, { id: g.id }).open, false);
});

test('телепорт: до камери за номером, ліфт у вузлі, у вестибюль; чужі значення відхиляються', () => {
    const S = setup();
    const sock = S.player(7, 0, 0, 0);
    let r = call(S.scp.handleTeleport, sock, { kind: 'cell', n: 31337 });
    const f = W.cellFront(31337);
    assert.equal(r.success, true);
    assert.equal(r.x, Math.round(f.x * 100) / 100);
    assert.equal(r.y, f.y);
    assert.equal(S.room.players.get(7).allowJump, true);
    S.advance(900);
    assert.equal(call(S.scp.handleTeleport, sock, { kind: 'cell', n: 0 }).code, 'bad_number');
    S.advance(900);
    assert.equal(call(S.scp.handleTeleport, sock, { kind: 'cell', n: 1.5 }).code, 'bad_number');
    S.advance(900);
    assert.equal(call(S.scp.handleTeleport, sock, { kind: 'cell', n: 100001 }).code, 'bad_number');
    S.advance(900);
    assert.equal(call(S.scp.handleTeleport, sock, { kind: 'lift', level: 3 }).code, 'too_far');        // після телепорту гравець у коридорі, не у вузлі
    S.advance(900);
    assert.equal(call(S.scp.handleTeleport, sock, { kind: 'spawn' }).success, true);
    S.advance(900);
    r = call(S.scp.handleTeleport, sock, { kind: 'lift', level: 4 });
    assert.equal(r.success, true);
    assert.equal(r.y, 4 * W.C.LEVEL_PITCH);
    S.advance(900);
    assert.equal(call(S.scp.handleTeleport, sock, { kind: 'lift', level: 10 }).code, 'bad_target');
    S.advance(900);
    assert.equal(call(S.scp.handleTeleport, sock, { kind: 'nope' }).code, 'bad_target');
    S.advance(900);
    assert.equal(call(S.scp.handleTeleport, sock, { kind: 'lift', level: 'x' }).code, 'bad_level');
});

test('телепорт не частіше, ніж раз на 0.8 с', () => {
    const S = setup();
    const sock = S.player(8, 0, 0, 0);
    assert.equal(call(S.scp.handleTeleport, sock, { kind: 'cell', n: 5 }).success, true);
    assert.equal(call(S.scp.handleTeleport, sock, { kind: 'cell', n: 6 }).code, 'rate');
});
