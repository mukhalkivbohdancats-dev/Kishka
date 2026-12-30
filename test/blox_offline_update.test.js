'use strict';
// «Грати офлайн» (друга кнопка на сторінці гри), автоматичне оновлення KishkaBlox (лише якщо вже скачано), сторінка завантаження APK.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const KT = path.join(ROOT, 'app', 'src', 'main', 'java', 'com', 'kishka', 'messenger');
const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');

test('офлайн: гра (game.js) сама запускає локальний світ і не звертається до сервера', async () => {
    const { loadGame } = require('./helpers/fakedom.js');
    const calls = [];
    const rec = (k) => (...a) => { calls.push([k, ...a]); };
    const android = { isOffline: () => true, offlineNick: () => 'Tester', ready: rec('ready'), started: rec('started'), log: rec('log'), failReason: rec('failReason'), fail: rec('fail'),
        sendState: rec('NET sendState'), state: rec('NET state'), rpc: rec('NET rpc'), carSpawn: rec('NET carSpawn'), carRemove: rec('NET carRemove') };
    const g = loadGame({ android });
    await new Promise((r) => setTimeout(r, 150));
    g.frame(40);
    const names = calls.map((c) => c[0]);
    assert.ok(names.includes('ready'), 'застосунку повідомлено, що сторінка готова');
    assert.ok(names.includes('started'), 'світ запустився сам, без відповіді сервера');
    assert.ok(!names.some((n) => n.startsWith('NET')), 'жодного звернення до мережі: ' + names.join(','));
    assert.ok(!names.includes('fail') && !names.includes('failReason'));
    // чат працює локально (без сервера) — у фейковому DOM немає введення, тому перевіряємо, що рушій не ламається при кадрах
    g.frame(60);
    assert.ok(!calls.some((c) => c[0].startsWith('NET')));
});

test('онлайн (звичайний вхід): гра чекає відповіді сервера й НЕ запускається сама', async () => {
    const { loadGame } = require('./helpers/fakedom.js');
    const calls = [];
    const rec = (k) => (...a) => { calls.push([k, ...a]); };
    const android = { isOffline: () => false, ready: rec('ready'), started: rec('started'), log: rec('log'), failReason: rec('failReason'), fail: rec('fail'), sendState: rec('sendState'), state: rec('state'), rpc: rec('rpc') };
    const g = loadGame({ android });
    await new Promise((r) => setTimeout(r, 150));
    g.frame(20);
    assert.ok(calls.some((c) => c[0] === 'ready'));
    assert.ok(!calls.some((c) => c[0] === 'started'), 'без KishkaGame.start() від застосунку світ не стартує');
});

test('офлайн: SCP: Laboratory і сайт (веб-міст) підтримують ?offline=1 та Android.isOffline()', () => {
    const scp = read(ROOT, 'blox_game', 'scp_game.js');
    assert.ok(/function isOffline\(\)/.test(scp) && /isOffline === 'function'/.test(scp) && /offline=1/.test(scp));
    assert.ok(/if \(offline\) \{ N\.sendState = null; N\.rpc = null; \}/.test(scp), 'офлайн: мережеві виклики вимкнено');
    const br = read(ROOT, 'web', 'web-bridge.js');
    assert.ok(/var OFFLINE = \/\[\?&\]offline=1/.test(br) && /isOffline: function \(\) \{ return OFFLINE; \}/.test(br));
    assert.ok(/if \(OFFLINE\) return;\s*\/\/ офлайн: жодних підключень/.test(br), 'офлайн: сокет не створюється');
    assert.ok(/!session && !CFG\.noRedirect && !OFFLINE/.test(br), 'офлайн працює без входу');
});

test('Android: дві кнопки на сторінці гри (синя онлайн, сіра офлайн), офлайн не чіпає сервер', () => {
    const g = read(KT, 'Bloxgame.kt');
    assert.ok(/var offline by mutableStateOf\(false\)/.test(g));
    assert.ok(/BloxGame\.offline = false\s+mode = 1/.test(g) && /BloxGame\.offline = true\s+mode = 2/.test(g), 'кнопки ставлять режим');
    assert.ok(/\.width\(96\.dp\)/.test(g) && /\.width\(132\.dp\)/.test(g) && /Color\(0xFFB9B9C2\)/.test(g), 'сіра кнопка коротша за синю');
    assert.ok(/BloxStrings\.get\("play_offline", lang\)/.test(g));
    assert.ok(/BloxGameController\(context\.applicationContext, email, lang, BloxGame\.offline\)/.test(g));
    // у режимі офлайн: без підписки на сокет, без входу в кімнату, без «Вийти» на сервері
    assert.ok(/if \(!offline\) try \{\s+BloxNet\.identifyAs\(email\)/.test(g), 'сокет не підписується');
    assert.ok(/if \(offline\) \{[^}]*BloxGame\.myId = 1[\s\S]*?\} else \{\s+pendingFirstJoin = true\s+join\(true\)/.test(g), 'join() лише онлайн');
    assert.ok(/if \(tellServer && !offline\)/.test(g));
    assert.ok(/fun isOffline\(\): Boolean = offline/.test(g));
    const tab = read(KT, 'Kishkabloxtab.kt');
    for (const [lang, word] of [['uk', 'Офлайн'], ['ru', 'Офлайн'], ['en', 'Offline']]) assert.ok(tab.includes('"play_offline" to "' + word + '"'), 'підпис кнопки ' + lang);
    assert.ok(/BloxGameDetail\(lang = lang,/.test(tab));
});

test('Android: автоматичне оновлення KishkaBlox — лише коли він уже скачаний', () => {
    const b = read(KT, 'Bloxinstall.kt');
    const auto = /fun autoUpdate\(context: Context\) \{[\s\S]*?\n    \}\n/.exec(b)[0];
    assert.ok(/filesPresent\(app\)\) return@post/.test(auto), 'не скачано — нічого не робимо');
    assert.ok(/BloxGame\.active\) return@post/.test(auto), 'під час гри не оновлюємо');
    assert.ok(auto.indexOf('filesPresent(app)') < auto.indexOf('checkForUpdate(app)'), 'спершу перевірка «скачано», потім перевірка оновлення');
    assert.ok(!/install\(/.test(auto), 'autoUpdate нічого не встановлює');
    assert.ok(/if \(!BloxGame\.active\) startUpdate\(app\)/.test(b), 'знайшли нову версію — оновлення починається саме');
    assert.ok(/AUTO_MIN_INTERVAL_MS = 30 \* 60 \* 1000L/.test(b));
    assert.ok(/BloxInstall\.autoUpdate\(context\)/.test(read(KT, 'KishkaManager.kt')), 'автоперевірка при запуску застосунку');
    // «Установити» (перша установка) лишається ручною: checkForUpdate не працює без встановлених файлів
    assert.ok(/if \(phase != Phase\.READY && phase != Phase\.INSTALLED\) return/.test(b));
});

test('сторінка завантаження APK: версія з build.yml, без кнопки релізів', () => {
    const dl = read(ROOT, 'web', 'download.html');
    assert.ok(!/id="rel"/.test(dl) && !/Усі релізи|Все релизы|All releases/.test(dl));
    assert.ok(/APP_VERSION/.test(dl) && /build\.yml/.test(dl) && /releases\/tags\/|API \+ 'tags\/v'/.test(dl));
    const yml = read(ROOT, '.github', 'workflows', 'build.yml');
    assert.ok(/^\s*APP_VERSION:\s*"[0-9][0-9A-Za-z._-]*"/m.test(yml), 'у build.yml є рядок APP_VERSION, який читає сайт');
    assert.ok(/KishkaMessenger_V\$\{APP_VERSION\}\.apk/.test(yml) && /TAG="v\$\{APP_VERSION\}"/.test(yml), 'ім\'я файла й тег у релізі збігаються з тим, що качає сайт');
});
