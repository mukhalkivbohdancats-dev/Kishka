'use strict';
// SCP: Laboratory — ядро світу (blox_game/scp_world.js): 100 000 камер, двері з кнопками, досьє трьома мовами, вестибюль без стін.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../blox_game/scp_world.js');
const C = W.C;

test('кожен номер 1..100000 має власну камеру, і положення дає той самий номер', () => {
    const seen = new Set();
    for (let n = 1; n <= C.TOTAL; n++) {
        const c = W.cellOf(n);
        assert.ok(c, 'камера для ' + n);
        assert.ok(c.L >= 0 && c.L < C.LEVELS && c.r >= 0 && c.r < C.ROWS && c.s >= 0 && c.s < C.SECTORS && c.m >= 0 && c.m < C.MODULES);
        assert.equal(W.numberAt(c.L, c.r, c.s, c.m, c.side), n);
        seen.add(c.L + ':' + c.r + ':' + c.s + ':' + c.m + ':' + c.side);
    }
    assert.equal(seen.size, C.TOTAL);
    assert.equal(W.cellOf(0), null);
    assert.equal(W.cellOf(100001), null);
    assert.equal(W.cellOf('abc'), null);
});

test('двері: id камер і воріт розбираються, чужі id відхиляються', () => {
    assert.equal(W.doorInfo('c1').id, 'c1');
    assert.equal(W.doorInfo('c100000').id, 'c100000');
    assert.equal(W.doorInfo('c100001'), null);
    assert.equal(W.doorInfo('c0'), null);
    assert.equal(W.doorInfo('g3.20.4.1').id, 'g3.20.4.1');
    assert.equal(W.doorInfo('g10.0.0.0'), null);
    assert.equal(W.doorInfo('g0.50.0.0'), null);
    assert.equal(W.doorInfo('g0.0.0.2'), null);
    for (const bad of ['', 'c', 'cx1', 'c1; drop', '../etc', null, undefined, 5, {}, 'c' + '9'.repeat(30)]) assert.equal(W.doorInfo(bad), null);
    const d = W.doorInfo('c12345');
    assert.equal(d.buttons.length, 2);
    for (const b of d.buttons) assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.z));
});

test('кнопка дверей камери стоїть на стіні з боку коридору, поруч із дверима', () => {
    for (const n of [1, 2, 7777, 50000, 99999, 100000]) {
        const c = W.cellOf(n), d = W.cellDoor(n);
        const corridorBtn = d.buttons[0];
        assert.ok(Math.abs(corridorBtn.x - d.x) <= 6, 'кнопка поруч із дверима (' + n + ')');
        // кнопка з боку коридору: по z вона далі від камери, ніж стіна
        const cz0 = c.zs + C.CORR_Z0, cz1 = cz0 + C.CORR_W;
        assert.ok(corridorBtn.z > cz0 - 0.5 && corridorBtn.z < cz1 + 0.5, 'кнопка в коридорі (' + n + ')');
    }
});

test('досьє: кожна мова, детерміновано, відомі об\'єкти мають власні тексти', () => {
    for (const lang of ['uk', 'ru', 'en']) {
        for (const n of [1, 2, 35, 49, 79, 96, 106, 173, 682, 914, 939, 999, 4242, 77777, 100000]) {
            const a = W.dossier(n, lang), b = W.dossier(n, lang);
            assert.deepEqual(a, b);
            assert.ok(a.name && a.description && a.containment && a.hazard, lang + ' ' + n);
            assert.equal(a.id, 'SCP-' + String(n).padStart(5, '0'));
        }
    }
    assert.match(W.dossier(173, 'en').name, /Sculpture/);
    assert.match(W.dossier(173, 'uk').name, /Скульптура/);
    assert.equal(W.dossier(0, 'uk'), null);
    // розподіл класів схожий на заплановану (55 / 30 / 12 / 2 / 1 %)
    const cnt = [0, 0, 0, 0, 0];
    for (let n = 1; n <= C.TOTAL; n += 7) cnt[W.scpProfile(n).cls]++;
    const tot = cnt.reduce((a, b) => a + b, 0);
    assert.ok(cnt[0] / tot > 0.5 && cnt[0] / tot < 0.6, 'Safe ' + cnt[0] / tot);
    assert.ok(cnt[2] / tot > 0.08 && cnt[2] / tot < 0.16, 'Keter ' + cnt[2] / tot);
    assert.ok(cnt[3] > 0 && cnt[4] > 0);
});

test('чанк сектора: 20 камер, 20 дверей камер + 2 ворота, кнопки є біля кожних дверей', () => {
    const ch = W.buildChunk(0, 1, 10);
    assert.equal(ch.cells.length, 20);
    assert.equal(ch.doors.length, 22);
    assert.equal(ch.plates.length, 20);
    for (const d of ch.doors) assert.ok(ch.buttons.some((b) => b.doorId === d.id), 'кнопка для ' + d.id);
    for (const c of ch.cells) assert.ok(c.n >= 1 && c.n <= C.TOTAL);
    const hub = W.buildChunk(0, 2, 10);
    assert.equal(hub.kiosks.length, 2);          // ряд 10 кратний 5: «Індекс SCP» і ліфт
    assert.equal(W.buildChunk(0, 2, 11).kiosks.length, 0);
    assert.equal(W.buildChunk(10, 1, 0), null);
    assert.equal(W.buildChunk(0, 21, 0), null);
});

test('вестибюль: початок координат вільний від стін, коло появи (радіус 6) теж', () => {
    const ch = W.buildChunk(0, 0, C.REF_ROW);
    const boxes = W.collisionBoxes(ch);
    for (let a = 0; a < 360; a += 15) {
        for (const rad of [0, 3, 6]) {
            const x = Math.cos(a * Math.PI / 180) * rad, z = Math.sin(a * Math.PI / 180) * rad;
            for (const b of boxes) {
                const inside = x > b.x0 - 1.2 && x < b.x1 + 1.2 && z > b.z0 - 1.2 && z < b.z1 + 1.2 && b.y1 > 0.5 && b.y0 < 5;
                assert.ok(!inside, 'у вестибюлі в точці ' + x.toFixed(1) + ',' + z.toFixed(1) + ' стіна ' + JSON.stringify([b.x0, b.x1, b.z0, b.z1]));
            }
        }
    }
});

test('телепорт: перед дверима камери — у коридорі, а не в стіні', () => {
    for (const n of [1, 2, 3, 200, 201, 10000, 10001, 55555, 100000]) {
        const f = W.cellFront(n), c = W.cellOf(n);
        const ch = W.buildChunk(c.L, 2 * c.s + 1, c.r);
        const boxes = W.collisionBoxes(ch);
        for (const b of boxes) {
            const inside = f.x > b.x0 - 1.2 && f.x < b.x1 + 1.2 && f.z > b.z0 - 1.2 && f.z < b.z1 + 1.2 && b.y1 > f.y + 0.5 && b.y0 < f.y + 5;
            assert.ok(!inside, 'телепорт до SCP-' + n + ' потрапляє в стіну');
        }
        assert.equal(f.y, c.y);
    }
});

test('ліфт: рівні 0..9, ціль у вузлі', () => {
    for (let L = 0; L < C.LEVELS; L++) {
        const t = W.liftTarget(L, W.hubStart(3) + 15, 500);
        assert.equal(t.y, L * C.LEVEL_PITCH);
        assert.equal(W.hubIndexAt(t.x), 3);
    }
    assert.equal(W.liftTarget(10, 0, 0), null);
    assert.equal(W.liftTarget(-1, 0, 0), null);
    const t = W.liftTarget(2, W.sectorStart(0) + 50, 0);       // не у вузлі -> вестибюль
    assert.equal(t.x, 0);
});

test('розташування: locate повертає номер камери поруч', () => {
    const c = W.cellOf(31337), f = W.cellFront(31337);
    const loc = W.locate(f.x, f.y, f.z);
    assert.equal(loc.L, c.L);
    assert.equal(loc.s, c.s);
    assert.equal(loc.r, c.r);
});
