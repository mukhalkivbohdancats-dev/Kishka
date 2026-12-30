#!/usr/bin/env node
// KishkaBlox — збирання сайту для GitHub Pages.
//   node web/build-site.js [--src <корінь репозиторію>] [--out <папка>]
// Бере ТОЙ САМИЙ код гри, що й застосунок (blox_game/*), додає сторінку входу й веб-міст з папки web/ та картинки з Assets/,
// і вставляє веб-міст у game.html. Нічого не переписується іншою мовою: game.js, physics.js, models.js лишаються як є.
// Змінна середовища KISHKA_SERVER (необов'язково) підміняє адресу сервера в web-config.js.
//
// Той самий збирач робить і сайт Kishka Messenger: ВЕБ-ВЕРСІЯ месенджера (web/messenger-index.html + messenger-app.js + messenger-style.css) і сторінку
// посилань на профіль (404.html): .../ID/153663 показує ім'я й аватарку, відкриває застосунок або веб-версію.
//   --layout messenger  КОРІНЬ = Kishka Messenger (kishka-messenger.github.io), профілі: <сайт>/ID/<число>, а KishkaBlox лежить у <сайт>/blox/  (основний варіант)
//   --layout blox       корінь = KishkaBlox, месенджер: <сайт>/messenger/, профілі: <сайт>/messenger/ID/<число>  (лише якщо знову створите окремий сайт KishkaBlox.github.io)
// Змінні середовища:
//   KISHKA_SERVER       основний сервер Kishka (чати, Gemini, ChatGPT) — для messenger-config.js та сторінки посилань
//   KISHKA_BLOX_SERVER  окремий сервіс KishkaBlox (Render «Kishka-blox») — для web-config.js
//   KISHKA_SITE         адреса сайту Kishka Messenger (для посилань на профіль у веб-версії)
//   KISHKA_BLOX_SITE    адреса сайту KishkaBlox (кнопка «Відкрити KishkaBlox»)
//   KISHKA_APK_URL      куди веде «Завантажити застосунок» (за замовчуванням <сайт>/download.html: вона сама качає найновіший APK із Releases)
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const SOCKET_IO_CDN = 'https://cdn.jsdelivr.net/npm/socket.io-client@4.7.5/dist/socket.io.min.js';
const WEB_FILES = ['index.html', 'lobby.js', 'web-bridge.js', 'web-config.js', 'web.css', 'server-pool.js'];
const ASSETS = ['Kishkablox.png', 'Realistic_cars.jpg', 'SCP_logo.png'];
// Сторінки ігор на сайті (у застосунку ті самі файли вантажаться з сервера). marker — тег, ПЕРЕД яким вставляється веб-міст.
const GAME_PAGES = [
    { file: 'game.html', marker: '<script src="world.js"></script>', game: '', avatar: '' },
    { file: 'scp.html', marker: '<script src="scp_world.js"></script>', game: 'scp_laboratory', avatar: 'Assets/SCP_logo.png', optional: true }
];
// Логотип застосунку (значок кнопки меню й сторінки посилань) лежить у ресурсах Android-проєкту
const LOGO_SRC = path.join('app', 'src', 'main', 'res', 'drawable-nodpi', 'logo_watermark.png');
// Файли месенджера лежать у web/ ПЛАСКО (без вкладених папок — так їх простіше завантажувати на GitHub). Ім'я в web/ -> ім'я на сайті.
const MESSENGER_MAP = {
    'messenger-index.html': 'index.html',
    'messenger-app.js': 'app.js',
    'messenger-style.css': 'app.css',
    'messenger-config.js': 'messenger-config.js',
    'link.js': 'link.js',
    'link.css': 'link.css',
    'messenger-blox.js': 'messenger-blox.js',     // вкладка KishkaBlox у месенджері (та сама, що в застосунку)
    'server-pool.js': 'server-pool.js',           // вибір основного / запасного сервера
    'download.html': 'download.html'              // автозавантаження найновішого APK із Releases
};
const MESSENGER_FILES = Object.keys(MESSENGER_MAP);
const REQUIRED = [].concat(
    ['index.html', 'lobby.js', 'web-bridge.js', 'web-config.js', 'web.css', '404.template.html'].map((f) => path.join('web', f)),
    MESSENGER_FILES.map((f) => path.join('web', f)),
    ['game.html', 'game.js', 'physics.js', 'models.js', 'world.js', 'camera.js', 'i18n.js', 'features.js', 'nuke.js', 'structures.js'].map((f) => path.join('blox_game', f)),
    ['Assets/Kishkablox.png', 'Assets/Realistic_cars.jpg'],
    ['servers.json']
);

// Перевірка ВСІХ потрібних файлів одразу (а не по одному): повертає список проблем українською. Порожній список = усе на місці.
function checkSource(srcRoot) {
    const problems = [];
    for (const rel of REQUIRED) if (!fs.existsSync(path.join(srcRoot, rel))) problems.push('немає файла ' + rel.split(path.sep).join('/'));
    const idx = path.join(srcRoot, 'web', 'index.html');
    if (fs.existsSync(idx)) {
        const html = fs.readFileSync(idx, 'utf8');
        if (!/id="loginView"/.test(html) || /link\.js/.test(html)) problems.push('web/index.html — це НЕ вхід KishkaBlox (схоже, туди потрапила сторінка Messenger); замініть його файлом web/index.html з інструкції');
    }
    // Захист від плутанини файлів (так вийшло, коли код скрипта потрапив у файл стилів і сайт став «без стилю»)
    const cssFile = path.join(srcRoot, 'web', 'messenger-style.css'), jsFile = path.join(srcRoot, 'web', 'messenger-app.js');
    if (fs.existsSync(cssFile) && !/:root\s*\{/.test(fs.readFileSync(cssFile, 'utf8'))) problems.push('web/messenger-style.css — це не файл стилів (схоже, туди потрапив код JavaScript); завантажте правильний messenger-style.css');
    if (fs.existsSync(jsFile) && /:root\s*\{/.test(fs.readFileSync(jsFile, 'utf8').slice(0, 3000))) problems.push('web/messenger-app.js — це не скрипт (схоже, туди потрапили стилі); завантажте правильний messenger-app.js');
    const cfg = path.join(srcRoot, 'web', 'messenger-config.js');
    if (fs.existsSync(cfg) && !/KISHKA_MSG/.test(fs.readFileSync(cfg, 'utf8'))) problems.push('web/messenger-config.js має не той вміст');
    return problems;
}

function arg(name, def) {
    const i = process.argv.indexOf(name);
    return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

function patchGameHtml(html, marker, game, avatar) {
    marker = marker || '<script src="world.js"></script>';
    if (html.split(marker).length !== 2) throw new Error('у сторінці гри має бути рівно один тег ' + marker);
    const inject = [
        '<script src="web-config.js"></script>',
        game ? '<script>window.KISHKA_WEB_GAME = \'' + game.replace(/[^a-z0-9_]/gi, '') + '\'; window.KISHKA_WEB_AVATAR = \'' + String(avatar || '').replace(/[^A-Za-z0-9_./-]/g, '') + '\';</script>' : '',
        '<script src="' + SOCKET_IO_CDN + '"></script>',
        '<script src="server-pool.js"></script>',
        '<script src="web-bridge.js"></script>'
    ].filter(Boolean).join('\n') + '\n';
    return html.replace(marker, inject + marker);
}

const REDIRECT_HTML = '<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>KishkaBlox</title><meta http-equiv="refresh" content="0; url=../index.html#blox"><script>location.replace("../index.html#blox");</script></head>' +
    '<body><p><a href="../index.html#blox">KishkaBlox</a></p></body></html>\n';

// Сайт KishkaBlox (гра + вхід + міст) у папку dir
function buildBlox(srcRoot, dir, opts) {
    const gameDir = path.join(srcRoot, 'blox_game');
    const webDir = path.join(srcRoot, 'web');
    if (!fs.existsSync(path.join(gameDir, 'game.html'))) throw new Error('не знайдено ' + path.join(gameDir, 'game.html'));
    fs.mkdirSync(path.join(dir, 'Assets'), { recursive: true });

    // 1) гра: усі файли blox_game, game.html — з вставленим мостом
    for (const name of fs.readdirSync(gameDir)) {
        const from = path.join(gameDir, name);
        if (!fs.statSync(from).isFile() || name.startsWith('.')) continue;
        const page = GAME_PAGES.find((g) => g.file === name);
        if (page) fs.writeFileSync(path.join(dir, name), patchGameHtml(fs.readFileSync(from, 'utf8'), page.marker, page.game, page.avatar));
        else fs.copyFileSync(from, path.join(dir, name));
    }
    // 2) сайт: вхід і міст
    for (const name of WEB_FILES) {
        const from = path.join(webDir, name);
        if (!fs.existsSync(from)) throw new Error('немає файла web/' + name);
        let data = fs.readFileSync(from);
        if (name === 'web-config.js' && opts && opts.bloxServer) {
            data = Buffer.from(data.toString('utf8').replace(/server:\s*'[^']*'/, "server: '" + opts.bloxServer.replace(/'/g, '') + "'"));
        }
        // Окремий сайт KishkaBlox (--layout blox): «Вийти з гри» веде на його власну сторінку входу, а не на вкладку месенджера
        if (name === 'web-config.js' && !(opts && opts.layout === 'messenger')) {
            data = Buffer.from(data.toString('utf8').replace(/home:\s*'[^']*'/, "home: 'index.html'"));
        }
        if (name === 'index.html' && opts && opts.layout === 'messenger') {
            // Окремого сайту KishkaBlox більше немає: /blox/ відкриває вкладку KishkaBlox месенджера (той самий вигляд і той самий акаунт)
            data = Buffer.from(REDIRECT_HTML);
        }
        fs.writeFileSync(path.join(dir, name), data);
    }
    // 3) картинки
    for (const name of ASSETS) {
        const from = path.join(srcRoot, 'Assets', name);
        if (fs.existsSync(from)) fs.copyFileSync(from, path.join(dir, 'Assets', name));
        else console.warn('УВАГА: немає Assets/' + name + ' — на сайті не буде цієї картинки');
    }
    const logo = path.join(srcRoot, LOGO_SRC);
    if (fs.existsSync(logo)) fs.copyFileSync(logo, path.join(dir, 'Assets', 'logo_watermark.png'));
    else console.warn('УВАГА: немає ' + LOGO_SRC + ' — значок меню на сайті буде порожній');
}

// Сайт посилань Kishka Messenger у папку dir; base — де ця папка лежить відносно кореня сайту ('/messenger/' або '/')
function buildMessenger(srcRoot, dir, base, opts) {
    const msgDir = path.join(srcRoot, 'web');
    fs.mkdirSync(dir, { recursive: true });
    const cfg = [];
    if (opts && opts.server) cfg.push("server: '" + opts.server.replace(/'/g, '') + "'");
    if (opts && opts.apk) cfg.push("apk: '" + opts.apk.replace(/'/g, '') + "'");
    const inject = (html) => cfg.length ? html.replace('window.KishkaMessengerSite = {', 'window.KishkaMessengerSite = { ' + cfg.join(', ') + ',') : html;
    // messenger-config.js: підміна адрес із змінних середовища (одне місце — без правки коду)
    const patchCfg = (code) => {
        const set = (key, val) => { if (val) code = code.replace(new RegExp(key + ":\\s*'[^']*'"), key + ": '" + String(val).replace(/'/g, '') + "'"); };
        set('server', opts && opts.server); set('site', opts && opts.site); set('bloxSite', opts && opts.bloxSite); set('apk', opts && opts.apk);
        return code;
    };
    // Код версії = хеш вмісту файлів месенджера. Він додається до адрес скрипта й стилів (?v=...), щоб браузер ніколи не змішував
    // СТАРИЙ скрипт із НОВИМИ стилями (GitHub Pages кешує файли до 10 хв) — саме така суміш ламала інтерфейс на планшетах.
    const crypto = require('crypto');
    const h = crypto.createHash('sha1');
    for (const name of MESSENGER_FILES) { const from = path.join(msgDir, name); if (fs.existsSync(from)) h.update(fs.readFileSync(from)); }
    const build = h.digest('hex').slice(0, 10);
    for (const name of MESSENGER_FILES) {
        const from = path.join(msgDir, name);
        if (!fs.existsSync(from)) throw new Error('немає файла web/' + name);
        const data = fs.readFileSync(from);
        const target = MESSENGER_MAP[name];
        if (name === 'messenger-config.js') fs.writeFileSync(path.join(dir, target), patchCfg(data.toString('utf8')));
        else if (name === 'messenger-app.js') fs.writeFileSync(path.join(dir, target), data.toString('utf8').replace('__BUILD__', build));
        else if (name === 'messenger-index.html') fs.writeFileSync(path.join(dir, target), data.toString('utf8').replace(/(href|src)="(app\.css|app\.js|messenger-config\.js|messenger-blox\.js|server-pool\.js)"/g, '$1="$2?v=' + build + '"'));
        else fs.writeFileSync(path.join(dir, target), data);
    }
    const logo = path.join(srcRoot, LOGO_SRC);
    if (fs.existsSync(logo)) fs.copyFileSync(logo, path.join(dir, 'logo_watermark.png'));
    // 404.html у КОРЕНІ сайту: GitHub Pages віддає її для будь-якої неіснуючої адреси, зокрема .../ID/153663 (не існує жодного файла за цим шляхом)
    return inject(fs.readFileSync(path.join(msgDir, '404.template.html'), 'utf8')).replace(/\{\{MSG_BASE\}\}/g, base).replace(/\{\{HOME\}\}/g, base).replace(/\{\{WEB_APP\}\}/g, base);
}

function build(srcRoot, outDir, opts) {
    opts = opts || {};
    const layout = opts.layout === 'messenger' ? 'messenger' : 'blox';
    const problems = checkSource(srcRoot);
    if (problems.length) throw new Error('Збирання сайту неможливе — у репозиторії Kishka не вистачає або не там лежить:\n  - ' + problems.join('\n  - '));
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.mkdirSync(outDir, { recursive: true });
    let notFound;
    if (layout === 'blox') {
        buildBlox(srcRoot, outDir, opts);
        notFound = buildMessenger(srcRoot, path.join(outDir, 'messenger'), '/messenger/', opts);
    } else {
        buildBlox(srcRoot, path.join(outDir, 'blox'), opts);
        notFound = buildMessenger(srcRoot, outDir, '/', opts);
    }
    fs.writeFileSync(path.join(outDir, '404.html'), notFound);
    // download.html: версія APK з рядка APP_VERSION у .github/workflows/build.yml (запасне значення; сторінка сама читає свіжий build.yml з GitHub)
    try {
        const yml = fs.readFileSync(path.join(srcRoot, '.github', 'workflows', 'build.yml'), 'utf8');
        const m = /^[ \t]*APP_VERSION:[ \t]*["']?([0-9][0-9A-Za-z._-]*)["']?/m.exec(yml);
        const dlFile = path.join(outDir, 'download.html');
        if (m && fs.existsSync(dlFile)) fs.writeFileSync(dlFile, fs.readFileSync(dlFile, 'utf8').replace("var BUILD_VERSION = '';", "var BUILD_VERSION = '" + m[1] + "';"));
        else if (!m) console.warn('УВАГА: у build.yml немає рядка APP_VERSION — download.html качатиме найновіший реліз');
    } catch (e) { console.warn('УВАГА: build.yml не прочитано (' + e.message + ') — download.html качатиме найновіший реліз'); }
    // servers.json (основний і запасні сервери) — у кожну папку, де є сторінка, що підключається до сервера
    const serversFile = path.join(srcRoot, 'servers.json');
    for (const d of (layout === 'blox' ? [outDir, path.join(outDir, 'messenger')] : [outDir, path.join(outDir, 'blox')])) fs.copyFileSync(serversFile, path.join(d, 'servers.json'));
    // Jekyll не потрібен: файли віддаються як є
    fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
    return fs.readdirSync(outDir);
}

module.exports = { build, buildBlox, buildMessenger, patchGameHtml, checkSource, SOCKET_IO_CDN, WEB_FILES, ASSETS, MESSENGER_FILES, MESSENGER_MAP };

if (require.main === module) {
    const src = path.resolve(arg('--src', path.join(__dirname, '..')));
    const out = path.resolve(arg('--out', path.join(src, '_site')));
    const files = build(src, out, {
        server: process.env.KISHKA_SERVER || '',
        bloxServer: process.env.KISHKA_BLOX_SERVER || '',
        site: process.env.KISHKA_SITE || '',
        bloxSite: process.env.KISHKA_BLOX_SITE || '',
        apk: process.env.KISHKA_APK_URL || (process.env.KISHKA_SITE ? process.env.KISHKA_SITE.replace(/\/+$/, '') + '/download.html' : ''),
        layout: arg('--layout', process.env.KISHKA_LAYOUT || 'messenger')
    });
    console.log('Сайт зібрано в ' + out + ': ' + files.join(', '));
}
