// =====================================================================
// SCP: Laboratory — клієнт гри: 3D-лабораторія на чистому WebGL (без сторонніх бібліотек), як і KishkaBlox «Realistic cars».
// Працює у WebView застосунку Kishka (файли встановлює KishkaBlox) і в браузері на сайті (web-bridge.js замінює застосунок).
// Файли: scp_world.js (світ і каталог 100 000 SCP — спільний із сервером), models.js (персонаж, примітиви геометрії), scp_game.js (цей файл), scp.html.
//
// Зв'язок із застосунком (window.Android) — той самий, що в game.js:
//   Android.ready() / started() / sendState(json) / failReason(text) / log(text) / rpc(подія, json, id)
//   KishkaGame.config / start / resync / roster / tick / respawn / serverEvent / rpcResult / lookAt / hidePlayer
// Події лабораторії (scp_server.js): scp_door_toggle { id }, scp_teleport { kind, n | level }, до клієнта — scp_door { id, open }.
//
// Керування, як у Roblox: джойстик зліва, стрибок і кнопка дії справа, палець по екрану — камера, два пальці — масштаб.
// Клавіатура (на сайті): WASD / стрілки, Пробіл, E — дія, F — ліхтарик, коліщатко — масштаб, перетягування мишею — камера.
// =====================================================================
(function () {
    'use strict';

    var W = window.ScpWorld, Models = window.KishkaModels;
    var C = W.C;

    // ---------------------------------------------------------------- зв'язок із застосунком
    function nativeFn(name) {
        var a = window.Android;
        return a && a[name] !== undefined ? function () { return a[name].apply(a, arguments); } : null;
    }
    // «Грати офлайн»: застосунок (Android.isOffline()) або сайт (?offline=1) запускає лабораторію без сервера: локальний світ, двері й телепорти
    // працюють на пристрої, інших гравців немає.
    function isOffline() {
        try { if (window.Android && typeof window.Android.isOffline === 'function' && window.Android.isOffline()) return true; } catch (e) { /* немає */ }
        return /[?&]offline=1(&|$)/.test(String(window.location && window.location.search));
    }
    var offline = isOffline();
    var standalone = !window.Android || offline;       // без застосунку (перевірка в браузері) або офлайн: локальна гра без мережі
    var N = { ready: nativeFn('ready'), started: nativeFn('started'), failReason: nativeFn('failReason'), fail: nativeFn('fail'), log: nativeFn('log'), sendState: nativeFn('sendState'), rpc: nativeFn('rpc') };
    if (offline) { N.sendState = null; N.rpc = null; }
    function offlineNick() {
        try { if (window.Android && typeof window.Android.offlineNick === 'function') { var n = String(window.Android.offlineNick() || '').trim(); if (n) return n.slice(0, 20); } } catch (e) { /* немає */ }
        try { var ss = JSON.parse(sessionStorage.getItem('kishkablox.web.session') || 'null'); if (ss && ss.nick) return String(ss.nick).slice(0, 20); } catch (e2) { /* немає */ }
        return 'Player';
    }
    function call(fn) {
        if (!fn) return;
        try { fn.apply(null, Array.prototype.slice.call(arguments, 1)); } catch (e) { /* застосунок закрив гру */ }
    }
    function nlog(text) { call(N.log, String(text).slice(0, 300)); if (standalone && window.console) console.log('[scp] ' + text); }
    function nfail(reason, text) {
        nlog('FAIL ' + reason + ': ' + text);
        if (N.failReason) call(N.failReason, reason + ': ' + String(text).slice(0, 200)); else call(N.fail);
    }

    // ---------------------------------------------------------------- мова
    var TX = {
        uk: {
            act_open: 'Відчинити двері', act_close: 'Зачинити двері', act_read: 'Прочитати досьє', act_index: 'Термінал «Індекс SCP»', act_lift: 'Ліфт',
            lobby: 'Вестибюль', hub: 'Вузол', corr: 'Коридор', level: 'Рівень', sector: 'Сектор', row: 'Ряд', near: 'Поруч',
            term_title: 'Індекс SCP', term_hint: 'Введіть номер від 1 до 100000', term_go: 'Телепорт', term_rand: 'Випадковий', term_bad: 'Немає такого номера', term_going: 'Телепорт\u2026', term_wait: 'Зачекайте секунду',
            lift_title: 'Ліфт', lift_hint: 'Оберіть рівень', lift_far: 'Ліфт працює лише у вузлах біля терміналів', lift_cur: 'Ви тут',
            go_far: 'Підійдіть ближче до кнопки', net_wait: 'Немає зв\u2019язку із сервером', teleported: 'Телепорт виконано', respawned: 'Ви у вестибюлі',
            cls: 'Клас', place: 'Розташування', close: 'Закрити', rtl: ''
        },
        ru: {
            act_open: 'Открыть дверь', act_close: 'Закрыть дверь', act_read: 'Прочитать досье', act_index: 'Терминал «Индекс SCP»', act_lift: 'Лифт',
            lobby: 'Вестибюль', hub: 'Узел', corr: 'Коридор', level: 'Уровень', sector: 'Сектор', row: 'Ряд', near: 'Рядом',
            term_title: 'Индекс SCP', term_hint: 'Введите номер от 1 до 100000', term_go: 'Телепорт', term_rand: 'Случайный', term_bad: 'Нет такого номера', term_going: 'Телепорт\u2026', term_wait: 'Подождите секунду',
            lift_title: 'Лифт', lift_hint: 'Выберите уровень', lift_far: 'Лифт работает только в узлах у терминалов', lift_cur: 'Вы здесь',
            go_far: 'Подойдите ближе к кнопке', net_wait: 'Нет связи с сервером', teleported: 'Телепорт выполнен', respawned: 'Вы в вестибюле',
            cls: 'Класс', place: 'Расположение', close: 'Закрыть', rtl: ''
        },
        en: {
            act_open: 'Open the door', act_close: 'Close the door', act_read: 'Read the file', act_index: 'SCP index terminal', act_lift: 'Lift',
            lobby: 'Lobby', hub: 'Hub', corr: 'Corridor', level: 'Level', sector: 'Sector', row: 'Row', near: 'Near',
            term_title: 'SCP Index', term_hint: 'Enter a number from 1 to 100000', term_go: 'Teleport', term_rand: 'Random', term_bad: 'No such number', term_going: 'Teleporting\u2026', term_wait: 'Wait a second',
            lift_title: 'Lift', lift_hint: 'Choose a level', lift_far: 'Lifts work only in hubs next to terminals', lift_cur: 'You are here',
            go_far: 'Move closer to the button', net_wait: 'No connection to the server', teleported: 'Teleported', respawned: 'You are in the lobby',
            cls: 'Class', place: 'Location', close: 'Close', rtl: ''
        }
    };
    var lang = (function () {
        var n = String((navigator && (navigator.language || navigator.userLanguage)) || 'en').toLowerCase();
        return n.indexOf('uk') === 0 ? 'uk' : (n.indexOf('ru') === 0 ? 'ru' : 'en');
    })();
    function t(key) { return (TX[lang] && TX[lang][key]) || TX.en[key] || key; }

    function $(id) { return document.getElementById(id); }
    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
    function nowMs() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
    function angDiff(a, b) { var d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

    // ---------------------------------------------------------------- налаштування
    var SEND_EVERY_MS = 90;
    var WALK = 16, GRAV = 70, JUMP_V = 26, RADIUS = 1.15, BODY_H = 4.8;
    var VIEW = 300;                     // на якій відстані будуємо чанки
    var KEEP = 520;                     // далі цього чанки вивантажуємо
    var DOOR_SECONDS = 1.1;
    var REACH = 9;                      // з якої відстані можна натиснути кнопку, прочитати табличку, користуватись терміналом

    function detectTier() {
        var cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 3;
        var score = cores + mem * 1.5;
        return score >= 15 ? 2 : (score >= 9 ? 1 : 0);
    }
    var TIER = detectTier();
    var TIER_CFG = [{ dpr: 1.0, aa: false, fogFar: 230, chunks: 3, ent: 70 }, { dpr: 1.5, aa: true, fogFar: 280, chunks: 4, ent: 95 }, { dpr: 2.0, aa: true, fogFar: 320, chunks: 5, ent: 120 }][TIER];

    // ---------------------------------------------------------------- матриці (column-major)
    var tmp16 = new Float32Array(16);
    var M = {
        ident: function (o) { for (var i = 0; i < 16; i++) o[i] = 0; o[0] = o[5] = o[10] = o[15] = 1; return o; },
        copy: function (o, a) { for (var i = 0; i < 16; i++) o[i] = a[i]; return o; },
        mul: function (o, a, b) {
            for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
                var s = 0;
                for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
                tmp16[c * 4 + r] = s;
            }
            for (var i = 0; i < 16; i++) o[i] = tmp16[i];
            return o;
        },
        translate: function (m, x, y, z) {
            m[12] += m[0] * x + m[4] * y + m[8] * z; m[13] += m[1] * x + m[5] * y + m[9] * z;
            m[14] += m[2] * x + m[6] * y + m[10] * z; m[15] += m[3] * x + m[7] * y + m[11] * z;
        },
        scale: function (m, sx, sy, sz) { for (var i = 0; i < 4; i++) { m[i] *= sx; m[4 + i] *= sy; m[8 + i] *= sz; } },
        rotateX: function (m, a) { var c = Math.cos(a), s = Math.sin(a); for (var i = 0; i < 4; i++) { var y = m[4 + i], z = m[8 + i]; m[4 + i] = y * c + z * s; m[8 + i] = z * c - y * s; } },
        rotateY: function (m, a) { var c = Math.cos(a), s = Math.sin(a); for (var i = 0; i < 4; i++) { var x = m[i], z = m[8 + i]; m[i] = x * c - z * s; m[8 + i] = x * s + z * c; } },
        rotateZ: function (m, a) { var c = Math.cos(a), s = Math.sin(a); for (var i = 0; i < 4; i++) { var x = m[i], y = m[4 + i]; m[i] = x * c + y * s; m[4 + i] = y * c - x * s; } },
        perspective: function (o, fovy, aspect, near, far) {
            var f = 1 / Math.tan(fovy / 2);
            for (var i = 0; i < 16; i++) o[i] = 0;
            o[0] = f / aspect; o[5] = f; o[10] = (far + near) / (near - far); o[11] = -1; o[14] = (2 * far * near) / (near - far);
            return o;
        },
        lookAt: function (o, ex, ey, ez, cx, cy, cz) {
            var zx = ex - cx, zy = ey - cy, zz = ez - cz;
            var zl = Math.sqrt(zx * zx + zy * zy + zz * zz) || 1;
            zx /= zl; zy /= zl; zz /= zl;
            var xx = zz, xy = 0, xz = -zx;
            var xl = Math.sqrt(xx * xx + xz * xz) || 1;
            xx /= xl; xz /= xl;
            var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
            o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
            o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0;
            o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
            o[12] = -(xx * ex + xy * ey + xz * ez); o[13] = -(yx * ex + yy * ey + yz * ez); o[14] = -(zx * ex + zy * ey + zz * ez); o[15] = 1;
            return o;
        }
    };

    // ---------------------------------------------------------------- WebGL-малювальник: колір вершин, ліхтарик «від камери», туман, світні й прозорі об'єкти
    var VS =
        'attribute vec3 aPos;\nattribute vec3 aNrm;\nattribute vec3 aCol;\n' +
        'uniform mat4 uVP;\nuniform mat4 uM;\nuniform mat3 uN;\n' +
        'varying vec3 vN;\nvarying vec3 vW;\nvarying vec3 vC;\n' +
        'void main() {\n  vec4 w = uM * vec4(aPos, 1.0);\n  vW = w.xyz;\n  vN = uN * aNrm;\n  vC = aCol;\n  gl_Position = uVP * w;\n}\n';
    var FS =
        '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
        'varying vec3 vN;\nvarying vec3 vW;\nvarying vec3 vC;\n' +
        'uniform vec3 uTint;\nuniform vec3 uCam;\nuniform vec3 uFog;\nuniform vec2 uFogR;\nuniform float uAlpha;\nuniform float uUnlit;\nuniform float uLamp;\n' +
        'void main() {\n' +
        '  vec3 n = normalize(vN);\n' +
        '  vec3 toCam = uCam - vW;\n  float dist = length(toCam);\n  vec3 V = toCam / max(dist, 0.001);\n' +
        '  float hemi = 0.5 + 0.5 * n.y;\n' +
        '  vec3 amb = mix(vec3(0.40, 0.41, 0.46), vec3(0.74, 0.76, 0.82), hemi);\n' +
        '  float ndl = max(dot(n, V), 0.0);\n' +
        '  float lamp = uLamp * ndl / (1.0 + dist * dist * 0.0022);\n' +
        '  vec3 c = vC * uTint;\n' +
        '  vec3 lit = c * (amb + vec3(1.0, 0.95, 0.84) * lamp);\n' +
        '  if (uUnlit > 0.5) lit = c;\n' +
        '  float fg = clamp((dist - uFogR.x) / (uFogR.y - uFogR.x), 0.0, 1.0);\n' +
        '  gl_FragColor = vec4(mix(min(lit, vec3(1.0)), uFog, fg), uAlpha);\n' +
        '}\n';
    var FOG = [0.035, 0.045, 0.07];
    var rendererSeq = 0;

    function createRenderer(canvas, o) {
        o = o || {};
        var gl = canvas.getContext('webgl', { antialias: !!o.aa, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' }) || canvas.getContext('experimental-webgl');
        if (!gl) throw new Error('no webgl');
        var id = ++rendererSeq;
        function compile(type, src) {
            var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s));
            return s;
        }
        var prog = gl.createProgram();
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
        ['aPos', 'aNrm', 'aCol'].forEach(function (n, i) { gl.bindAttribLocation(prog, i, n); });
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(prog));
        var loc = {};
        ['uVP', 'uM', 'uN', 'uTint', 'uCam', 'uFog', 'uFogR', 'uAlpha', 'uUnlit', 'uLamp'].forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);

        function mesh(geo) {
            if (!geo.__gl) geo.__gl = {};
            if (geo.__gl[id]) return geo.__gl[id];
            var n = geo.pos.length / 3;
            var data = new Float32Array(n * 9);
            for (var i = 0; i < n; i++) {
                data[i * 9] = geo.pos[i * 3]; data[i * 9 + 1] = geo.pos[i * 3 + 1]; data[i * 9 + 2] = geo.pos[i * 3 + 2];
                data[i * 9 + 3] = geo.nrm[i * 3]; data[i * 9 + 4] = geo.nrm[i * 3 + 1]; data[i * 9 + 5] = geo.nrm[i * 3 + 2];
                data[i * 9 + 6] = geo.col[i * 3]; data[i * 9 + 7] = geo.col[i * 3 + 1]; data[i * 9 + 8] = geo.col[i * 3 + 2];
            }
            var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
            var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(geo.idx), gl.STATIC_DRAW);
            var m = { vb: vb, ib: ib, count: geo.idx.length };
            geo.__gl[id] = m;
            return m;
        }
        var cur = null;
        function bind(m) {
            if (cur === m) return;
            cur = m;
            gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
            gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
            gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12);
            gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 36, 24);
        }
        var IDENT = M.ident(new Float32Array(16));
        var nm = new Float32Array(9);
        // нормальна матриця = матриця кофакторів верхнього лівого 3x3 (обернена транспонована з точністю до числа): правильна й для несиметричного масштабу
        function normalMat(m) {
            var a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
            nm[0] = e * i - f * h; nm[1] = f * g - d * i; nm[2] = d * h - e * g;
            nm[3] = c * h - b * i; nm[4] = a * i - c * g; nm[5] = b * g - a * h;
            nm[6] = b * f - c * e; nm[7] = c * d - a * f; nm[8] = a * e - b * d;
            return nm;
        }
        var lampLevel = 0.6;
        return {
            gl: gl,
            begin: function (vp, cam, w, h) {
                gl.viewport(0, 0, w, h);
                gl.clearColor(FOG[0], FOG[1], FOG[2], 1);
                gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
                gl.useProgram(prog);
                gl.uniformMatrix4fv(loc.uVP, false, vp);
                gl.uniform3f(loc.uCam, cam[0], cam[1], cam[2]);
                gl.uniform3f(loc.uFog, FOG[0], FOG[1], FOG[2]);
                gl.uniform2f(loc.uFogR, o.fogNear || 60, o.fogFar || 260);
                gl.uniform1f(loc.uLamp, lampLevel);
                gl.uniform1f(loc.uUnlit, 0); gl.uniform1f(loc.uAlpha, 1);
                gl.uniform3f(loc.uTint, 1, 1, 1);
                cur = null;
                gl.disable(gl.BLEND); gl.depthMask(true);
            },
            setLamp: function (v) { lampLevel = v; },
            blend: function (on) { if (on) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); } },
            // m — матриця моделі (або null = одинична); tint — множник кольору; unlit — без освітлення; alpha — прозорість
            draw: function (geo, m, tint, unlit, alpha) {
                var mm = mesh(geo);
                bind(mm);
                var mat = m || IDENT;
                gl.uniformMatrix4fv(loc.uM, false, mat);
                gl.uniformMatrix3fv(loc.uN, false, m ? normalMat(mat) : nm0());
                if (tint) gl.uniform3f(loc.uTint, tint[0], tint[1], tint[2]); else gl.uniform3f(loc.uTint, 1, 1, 1);
                gl.uniform1f(loc.uUnlit, unlit ? 1 : 0);
                gl.uniform1f(loc.uAlpha, alpha === undefined ? 1 : alpha);
                gl.drawElements(gl.TRIANGLES, mm.count, gl.UNSIGNED_SHORT, 0);
            },
            release: function (geo) {
                var m = geo.__gl && geo.__gl[id];
                if (!m) return;
                gl.deleteBuffer(m.vb); gl.deleteBuffer(m.ib);
                delete geo.__gl[id];
                if (cur === m) cur = null;
            }
        };
        function nm0() { nm[0] = 1; nm[1] = 0; nm[2] = 0; nm[3] = 0; nm[4] = 1; nm[5] = 0; nm[6] = 0; nm[7] = 0; nm[8] = 1; return nm; }
    }

    // ---------------------------------------------------------------- пакети геометрії (коробки; розбиваються, щоб не перевищити 16-бітні індекси)
    var FACES = [
        { n: [0, 0, 1], f: 0.94, v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
        { n: [0, 0, -1], f: 0.9, v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
        { n: [1, 0, 0], f: 0.86, v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
        { n: [-1, 0, 0], f: 0.82, v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
        { n: [0, 1, 0], f: 1.0, v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
        { n: [0, -1, 0], f: 0.6, v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] }
    ];
    function Batch() { this.geos = []; this.g = Models.newGeo(); }
    Batch.prototype.box = function (x0, x1, y0, y1, z0, z1, col) {
        if (this.g.pos.length / 3 > 64000) { this.geos.push(this.g); this.g = Models.newGeo(); }
        var g = this.g, X = [x0, x1], Y = [y0, y1], Z = [z0, z1];
        for (var f = 0; f < 6; f++) {
            var F = FACES[f], base = g.pos.length / 3;
            for (var k = 0; k < 4; k++) {
                var v = F.v[k];
                g.pos.push(X[v[0]], Y[v[1]], Z[v[2]]);
                g.nrm.push(F.n[0], F.n[1], F.n[2]);
                g.col.push(col[0] * F.f, col[1] * F.f, col[2] * F.f);
            }
            g.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
    };
    Batch.prototype.done = function () { if (this.g.pos.length) this.geos.push(this.g); this.g = Models.newGeo(); return this.geos; };

    var UNIT = (function () { var b = new Batch(); b.box(-0.5, 0.5, -0.5, 0.5, -0.5, 0.5, [1, 1, 1]); return b.done()[0]; })();

    // ---------------------------------------------------------------- чанки лабораторії
    var chunks = {};            // ключ "L:cx:r" -> чанк
    var chunkOrder = [];
    var doorState = {};         // id -> { t: 0..1 (0 зачинено), target: 0|1 }
    var BTN_COLOR = [0.1, 1.0, 0.32], BTN_PLATE = [0.12, 0.13, 0.16];

    function doorSt(id) { var s = doorState[id]; if (!s) s = doorState[id] = { t: 0, target: 0 }; return s; }
    function setDoor(id, open, instant) {
        var s = doorSt(id); s.target = open ? 1 : 0;
        if (instant) s.t = s.target;
    }

    function makeChunk(L, cx, r) {
        var d = W.buildChunk(L, cx, r);
        if (!d) return null;
        var S = new Batch(), Lg = new Batch(), G = new Batch(), i;
        for (i = 0; i < d.solids.length; i++) { var b = d.solids[i]; S.box(b.x0, b.x1, b.y0, b.y1, b.z0, b.z1, b.color); }
        for (i = 0; i < d.decor.length; i++) { var dc = d.decor[i]; S.box(dc.x0, dc.x1, dc.y0, dc.y1, dc.z0, dc.z1, dc.color); }
        for (i = 0; i < d.lights.length; i++) { var l = d.lights[i]; Lg.box(l.x0, l.x1, l.y0, l.y1, l.z0, l.z1, l.color); }
        for (i = 0; i < d.glass.length; i++) { var gb = d.glass[i]; G.box(gb.x0, gb.x1, gb.y0, gb.y1, gb.z0, gb.z1, gb.color); }
        for (i = 0; i < d.buttons.length; i++) {
            var bt = d.buttons[i], alongX = bt.nz !== 0;
            var hx = alongX ? 0.7 : 0.2, hz = alongX ? 0.2 : 0.7;
            Lg.box(bt.x - hx, bt.x + hx, bt.y - 0.7, bt.y + 0.7, bt.z - hz, bt.z + hz, BTN_COLOR);
            var px = bt.x - bt.nx * 0.2, pz = bt.z - bt.nz * 0.2, phx = alongX ? 1.0 : 0.1, phz = alongX ? 0.1 : 1.0;
            S.box(px - phx, px + phx, bt.y - 1.0, bt.y + 2.0, pz - phz, pz + phz, BTN_PLATE);
        }
        for (i = 0; i < d.plates.length; i++) {
            var pl = d.plates[i], prof = W.scpProfile(pl.n);
            S.box(pl.x - 2.4, pl.x + 2.4, pl.y - 0.7, pl.y + 0.8, pl.z - 0.12, pl.z + 0.12, [0.1, 0.11, 0.14]);
            Lg.box(pl.x - 2.4, pl.x + 2.4, pl.y + 0.8, pl.y + 1.05, pl.z - 0.14, pl.z + 0.14, prof.classColor);
        }
        var boxes = W.collisionBoxes(d);
        var cam = [];
        for (i = 0; i < d.solids.length; i++) if (d.solids[i].solid) cam.push(d.solids[i]);
        var ch = { key: L + ':' + cx + ':' + r, L: L, cx: cx, r: r, d: d, solid: S.done(), light: Lg.done(), glass: G.done(), boxes: boxes, camBoxes: cam, ledColor: null };
        ch.midX = (d.x0 + d.x1) / 2; ch.midZ = (d.z0 + d.z1) / 2;
        ch.rad = Math.sqrt(Math.pow((d.x1 - d.x0) / 2, 2) + Math.pow((d.z1 - d.z0) / 2, 2));
        for (i = 0; i < d.doors.length; i++) doorSt(d.doors[i].id);
        return ch;
    }

    function freeChunk(ch) {
        ['solid', 'light', 'glass'].forEach(function (k) { ch[k].forEach(function (g) { R.release(g); }); });
    }

    // чанки, які мають бути завантажені (рівень гравця, у радіусі VIEW)
    var building = 0;
    function updateChunks(budget) {
        var need = W.chunksNear(me.x, me.z, VIEW);
        need.sort(function (a, b) { return a[2] - b[2]; });
        var built = 0, wanted = {};
        for (var i = 0; i < need.length; i++) {
            var key = me.L + ':' + need[i][0] + ':' + need[i][1];
            wanted[key] = true;
            if (!chunks[key] && built < budget) {
                var ch = makeChunk(me.L, need[i][0], need[i][1]);
                if (ch) { chunks[key] = ch; chunkOrder.push(key); built++; }
            }
        }
        // вивантаження далеких чанків і чанків інших рівнів
        for (var j = chunkOrder.length - 1; j >= 0; j--) {
            var k = chunkOrder[j], c = chunks[k];
            var dx = Math.max(c.d.x0 - me.x, 0, me.x - c.d.x1), dz = Math.max(c.d.z0 - me.z, 0, me.z - c.d.z1);
            if (c.L !== me.L || Math.sqrt(dx * dx + dz * dz) > KEEP) { freeChunk(c); delete chunks[k]; chunkOrder.splice(j, 1); }
        }
        return built;
    }

    // ---------------------------------------------------------------- моделі SCP (процедурні; відомі об'єкти мають власні)
    function sph(g, c, r, col, seg) { Models.superEllipsoid(g, { n: 2, s: [r, r, r], c: c, color: col, seg: seg || [10, 8] }); }
    function ell(g, c, s, col, n, seg, rot) { Models.superEllipsoid(g, { n: n || 2, s: s, c: c, color: col, seg: seg || [12, 8], rot: rot }); }
    function shade(c, k) { return [clamp(c[0] * k, 0, 1), clamp(c[1] * k, 0, 1), clamp(c[2] * k, 0, 1)]; }
    // кінцівка від p0 до p1 (капсула потрібного радіуса)
    function limb(g, p0, p1, r, col) {
        var dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
        var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
        var ux = dx / len, uy = dy / len, uz = dz / len;
        var a = -Math.asin(clamp(ux, -1, 1)), b = Math.atan2(uz, uy);
        Models.capsule(g, { c: [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2], r: r, h: Math.max(0.01, len - 2 * r), rot: [b, 0, a], color: col, seg: 8 });
    }
    function eyePair(g, y, z, sep, r, col) {
        [-1, 1].forEach(function (sx) { sph(g, [sx * sep, y, z], r, col || [1, 1, 1], [8, 6]); sph(g, [sx * sep, y, z + r * 0.62], r * 0.5, [0.03, 0.03, 0.05], [6, 5]); });
    }
    var WHITE = [0.96, 0.96, 0.94], DARK = [0.05, 0.05, 0.07];

    function humanoid(g, p, rr, o) {
        o = o || {};
        var s = o.scale || 1, skin = o.skin || [clamp(p.col[0] * 0.5 + 0.45, 0, 1), clamp(p.col[1] * 0.5 + 0.4, 0, 1), clamp(p.col[2] * 0.5 + 0.35, 0, 1)];
        var cloth = o.cloth || p.col, pants = o.pants || shade(p.col2, 0.45), h = o.h || 1;
        var y0 = (o.y0 || 0);
        [-1, 1].forEach(function (sx) {
            limb(g, [sx * 0.7 * s, y0 + 3.3 * h, 0], [sx * 0.85 * s, y0 + 0.5, 0.15], 0.5 * s, pants);
            ell(g, [sx * 0.85 * s, y0 + 0.28, 0.45 * s], [0.5 * s, 0.3, 0.85 * s], DARK, 2.4, [8, 6]);
        });
        ell(g, [0, y0 + 4.7 * h, 0], [1.3 * s, 1.7 * h, 0.85 * s], cloth, 2.6, [14, 10]);
        var armUp = o.armsUp ? 1 : 0;
        [-1, 1].forEach(function (sx) {
            var shoulder = [sx * 1.45 * s, y0 + 5.9 * h, 0];
            var hand = armUp ? [sx * 1.1 * s, y0 + 7.7 * h, 1.1 * s] : [sx * (1.6 + rr() * 0.5) * s, y0 + 3.0 * h, 0.5 * s + (o.reach || 0)];
            limb(g, shoulder, hand, 0.42 * s, cloth);
            sph(g, hand, 0.5 * s, skin, [8, 6]);
        });
        ell(g, [0, y0 + 6.7 * h, 0], [0.4 * s, 0.3, 0.4 * s], skin, 2, [8, 6]);
        sph(g, [0, y0 + 7.6 * h, 0], 0.95 * s, skin, [12, 9]);
        if (!o.noEyes) eyePair(g, y0 + 7.7 * h, 0.8 * s, 0.38 * s, 0.17 * s, o.eyeCol || WHITE);
        if (o.hair) ell(g, [0, y0 + 8.1 * h, -0.1], [1.0 * s, 0.6, 1.0 * s], o.hair, 2.2, [10, 6]);
    }
    function quadruped(g, p, rr, o) {
        o = o || {};
        var col = o.col || p.col, s = o.scale || 1;
        ell(g, [0, 2.8 * s, 0], [1.4 * s, 1.5 * s, 3.0 * s], col, 2.3, [14, 10]);
        ell(g, [0, 3.5 * s, 3.4 * s], [0.9 * s, 0.95 * s, 1.35 * s], col, 2.3, [10, 8]);
        if (!o.noEyes) eyePair(g, 3.8 * s, 4.5 * s, 0.45 * s, 0.17 * s, [1, 0.9, 0.3]);
        else ell(g, [0, 3.0 * s, 4.7 * s], [0.5 * s, 0.25 * s, 0.7 * s], [0.45, 0.05, 0.08], 2.2, [8, 6]);
        [[-1, 1.9], [1, 1.9], [-1, -1.9], [1, -1.9]].forEach(function (L2) {
            limb(g, [L2[0] * 1.0 * s, 2.5 * s, L2[1] * s], [L2[0] * 1.2 * s, 0.4, L2[1] * s + 0.3], 0.45 * s, shade(col, 0.8));
        });
        limb(g, [0, 3.0 * s, -2.8 * s], [0, 2.0 * s, -5.0 * s], 0.4 * s, shade(col, 0.85));
    }

    var BUILDERS = {
        humanoid: function (g, p, rr) { humanoid(g, p, rr, { scale: 0.9 + rr() * 0.2, hair: rr() < 0.5 ? shade(p.col2, 0.5) : null }); if (p.parts > 6) { limb(g, [1.4, 5.5, 0], [2.9, 4.2, 0.9], 0.35, p.col); limb(g, [-1.4, 5.5, 0], [-2.9, 4.2, 0.9], 0.35, p.col); } },
        blob: function (g, p, rr) {
            var s = p.scale * 1.15;
            ell(g, [0, 2.6 * s, 0], [3.4 * s, 2.7 * s, 3.4 * s], p.col, 2.2, [16, 12]);
            for (var i = 0; i < p.parts + 2; i++) { var a = rr() * 6.283, e = rr() * 1.2 + 0.2; ell(g, [Math.cos(a) * 2.6 * s, 2.6 * s + Math.sin(e) * 2.2 * s, Math.sin(a) * 2.6 * s], [0.8 + rr() * 0.8, 0.7 + rr() * 0.6, 0.8 + rr()], p.col2, 2, [8, 6]); }
            eyePair(g, 3.4 * s, 3.0 * s, 1.0 * s, 0.55 * s, WHITE);
        },
        orbs: function (g, p, rr) {
            sph(g, [0, 5.2, 0], 1.8 * p.scale, p.col, [14, 10]);
            for (var i = 0; i < p.parts + 3; i++) { var a = (i / (p.parts + 3)) * 6.283; sph(g, [Math.cos(a) * 4, 5.2 + Math.sin(a * 2.3) * 1.6, Math.sin(a) * 4], 0.55 + rr() * 0.4, p.col2, [8, 6]); }
            ell(g, [0, 0.35, 0], [1.2, 0.35, 1.2], [0.25, 0.26, 0.3], 3, [10, 4]);
        },
        crystal: function (g, p, rr) {
            for (var i = 0; i < p.parts + 4; i++) {
                var a = rr() * 6.283, d = rr() * 2.6, h = 2.5 + rr() * 6;
                Models.box(g, { c: [Math.cos(a) * d, h / 2, Math.sin(a) * d], s: [0.35 + rr() * 0.5, h / 2, 0.35 + rr() * 0.5], rot: [(rr() - 0.5) * 0.5, rr() * 3, (rr() - 0.5) * 0.5], color: i % 2 ? p.col : p.col2 });
            }
        },
        tentacles: function (g, p, rr) {
            ell(g, [0, 1.6, 0], [2.4, 1.6, 2.4], p.col, 2.3, [12, 8]);
            for (var i = 0; i < p.parts + 3; i++) {
                var a = (i / (p.parts + 3)) * 6.283 + rr() * 0.3, r1 = 1.2, r2 = 3.2 + rr() * 1.2, h2 = 3.5 + rr() * 3.5;
                var mid = [Math.cos(a) * r2, 2.4, Math.sin(a) * r2], top = [Math.cos(a) * (r2 * 0.55), h2 + 1, Math.sin(a) * (r2 * 0.55)];
                limb(g, [Math.cos(a) * r1, 1.8, Math.sin(a) * r1], mid, 0.55, p.col);
                limb(g, mid, top, 0.4, p.col2);
                sph(g, top, 0.48, shade(p.col2, 1.2), [8, 6]);
            }
        },
        statue: function (g, p, rr) {
            Models.box(g, { c: [0, 0.6, 0], s: [2.2, 0.6, 2.2], color: [0.45, 0.45, 0.48] });
            humanoid(g, p, rr, { y0: 1.2, scale: 0.95, skin: [0.6, 0.6, 0.58], cloth: [0.58, 0.58, 0.56], pants: [0.52, 0.52, 0.5], armsUp: false, reach: 1.6, noEyes: false, eyeCol: [0.1, 0.1, 0.1] });
        },
        cube: function (g, p) {
            Models.box(g, { c: [0, 2.6, 0], s: [2.6, 2.6, 2.6], color: p.col });
            Models.box(g, { c: [0, 0.2, 0], s: [3.0, 0.2, 3.0], color: shade(p.col2, 0.5) });
            sph(g, [0, 2.8, 2.5], 1.3, WHITE, [12, 9]); sph(g, [0, 2.8, 3.55], 0.65, p.col2, [8, 6]); sph(g, [0, 2.8, 4.05], 0.3, DARK, [6, 5]);
        },
        doll: function (g, p, rr) {
            Models.cylinder(g, { c: [0, 1.8, 0], r: 1.9, r2: 0.7, h: 3.6, color: p.col, seg: 12 });
            sph(g, [0, 4.9, 0], 1.45, [0.95, 0.9, 0.84], [12, 9]);
            eyePair(g, 5.0, 1.2, 0.55, 0.38, DARK);
            ell(g, [0, 4.5, 1.35], [0.4, 0.12, 0.1], [0.7, 0.15, 0.2], 2, [6, 4]);
            ell(g, [0, 5.9, -0.1], [1.5, 0.7, 1.5], shade(p.col2, 0.6), 2.2, [10, 6]);
            limb(g, [1.2, 3.0, 0], [2.0, 1.5, 0.5], 0.35, [0.95, 0.9, 0.84]); limb(g, [-1.2, 3.0, 0], [-2.0, 1.5, 0.5], 0.35, [0.95, 0.9, 0.84]);
        },
        spider: function (g, p, rr) {
            ell(g, [0, 3.0, 0], [1.7, 1.3, 2.4], p.col, 2.2, [12, 8]);
            ell(g, [0, 3.2, 2.5], [1.0, 0.9, 1.0], p.col2, 2.2, [10, 6]);
            eyePair(g, 3.5, 3.3, 0.45, 0.2, [1, 0.2, 0.2]);
            for (var i = 0; i < 4; i++) [-1, 1].forEach(function (sx) {
                var z = -1.6 + i * 1.5, knee = [sx * 3.6, 5.6, z * 1.2], foot = [sx * 5.6, 0.2, z * 1.7];
                limb(g, [sx * 1.3, 3.2, z], knee, 0.28, shade(p.col, 0.8)); limb(g, knee, foot, 0.22, shade(p.col, 0.7));
            });
        },
        eyes: function (g, p, rr) {
            ell(g, [0, 3.4, 0], [3.1, 3.1, 3.1], p.col, 2, [16, 12]);
            for (var i = 0; i < 16 + p.parts * 3; i++) {
                var a = rr() * 6.283, e = (rr() * 1.7) - 0.4, cx = Math.cos(e), dx = Math.cos(a) * cx, dy = Math.sin(e), dz = Math.sin(a) * cx;
                sph(g, [dx * 3.0, 3.4 + dy * 3.0, dz * 3.0], 0.55, WHITE, [8, 6]); sph(g, [dx * 3.45, 3.4 + dy * 3.45, dz * 3.45], 0.27, DARK, [6, 5]);
            }
        },
        mask: function (g, p) {
            Models.cylinder(g, { c: [0, 1.5, 0], r: 0.9, r2: 1.3, h: 3, color: [0.3, 0.3, 0.34], seg: 10 });
            ell(g, [0, 5.4, 0], [2.0, 2.6, 0.7], [0.95, 0.94, 0.9], 2.3, [14, 10]);
            [-1, 1].forEach(function (sx) { ell(g, [sx * 0.8, 5.8, 0.55], [0.45, 0.3, 0.3], DARK, 2, [8, 6]); });
            ell(g, [0, 4.4, 0.5], [0.6, 0.22, 0.3], [0.5, 0.1, 0.12], 2, [8, 6]);
        },
        beast: function (g, p, rr) { quadruped(g, p, rr, { noEyes: p.curated, col: p.curated ? [0.74, 0.36, 0.34] : p.col }); },
        // ----- відомі об'єкти
        tall: function (g, p) {
            limb(g, [0, 0.4, 0], [0.4, 4.6, 0.4], 0.8, [0.84, 0.8, 0.77]);
            ell(g, [0, 6.0, 0], [1.1, 3.0, 0.8], [0.84, 0.8, 0.77], 2.4, [12, 8]);
            sph(g, [0, 9.4, 0.2], 1.0, [0.8, 0.76, 0.72], [10, 8]);
            [-1, 1].forEach(function (sx) { limb(g, [sx * 1.3, 8.2, 0], [sx * 0.5, 9.6, 1.1], 0.4, [0.84, 0.8, 0.77]); sph(g, [sx * 0.45, 9.6, 1.25], 0.55, [0.88, 0.84, 0.8], [8, 6]); });
        },
        plague: function (g, p) {
            Models.lathe(g, { profile: [[0, 0], [2.4, 0], [2.2, 1], [1.5, 4], [1.0, 6.2], [0, 6.2]], seg: 14, color: [0.1, 0.1, 0.12] });
            sph(g, [0, 7.2, 0], 0.95, [0.14, 0.14, 0.16], [10, 8]);
            Models.cylinder(g, { c: [0, 7.7, 0], r: 1.5, h: 0.14, color: [0.06, 0.06, 0.08], seg: 12 });
            Models.cylinder(g, { c: [0, 8.1, 0], r: 0.9, h: 0.8, color: [0.06, 0.06, 0.08], seg: 12 });
            Models.cylinder(g, { c: [0, 7.1, 1.2], r: 0.55, r2: 0.06, h: 2.0, rot: [Math.PI / 2 + 0.25, 0, 0], color: [0.7, 0.66, 0.55], seg: 8 });
            [-1, 1].forEach(function (sx) { sph(g, [sx * 0.42, 7.5, 0.75], 0.22, [0.9, 0.75, 0.2], [6, 5]); limb(g, [sx * 1.3, 5.6, 0], [sx * 1.0, 3.8, 1.3], 0.4, [0.1, 0.1, 0.12]); });
        },
        jelly: function (g, p) {
            ell(g, [0, 2.7, 0], [3.4, 2.7, 3.2], [1.0, 0.55, 0.12], 2.1, [16, 12]);
            ell(g, [-1.2, 4.2, 1.0], [1.0, 0.6, 0.8], [1.0, 0.78, 0.45], 2, [8, 6]);
            eyePair(g, 3.4, 2.9, 1.0, 0.5, WHITE);
            for (var i = -4; i <= 4; i++) sph(g, [i * 0.3, 1.7 + 0.05 * i * i, 3.1 - Math.abs(i) * 0.05], 0.15, [0.4, 0.1, 0.05], [6, 5]);
        },
        lizard: function (g, p) {
            var c = [0.2, 0.34, 0.2];
            ell(g, [0, 2.4, 0], [1.9, 1.8, 5.2], c, 2.2, [16, 10]);
            ell(g, [0, 2.9, 5.6], [1.2, 1.1, 1.8], shade(c, 1.1), 2.2, [12, 8]);
            eyePair(g, 3.4, 6.5, 0.7, 0.22, [1, 0.8, 0.1]);
            [[-1, 2.6], [1, 2.6], [-1, -2.6], [1, -2.6]].forEach(function (L2) { limb(g, [L2[0] * 1.6, 1.8, L2[1]], [L2[0] * 2.4, 0.4, L2[1] + 0.5], 0.7, shade(c, 0.85)); });
            limb(g, [0, 2.2, -4.8], [0, 1.4, -8.5], 0.9, shade(c, 0.85));
            for (var i = 0; i < 7; i++) Models.box(g, { c: [0, 4.4, -3 + i * 1.5], s: [0.12, 0.55, 0.25], color: shade(c, 0.6) });
        },
        blackman: function (g, p) {
            Models.cylinder(g, { c: [0, 0.03, 0], r: 3.2, h: 0.06, color: [0.02, 0.02, 0.025], seg: 14 });
            var c = [0.03, 0.03, 0.04];
            [-1, 1].forEach(function (sx) { limb(g, [sx * 0.6, 3.3, 0], [sx * 0.8, 0.3, 0.2], 0.4, c); limb(g, [sx * 1.4, 6.2, 0], [sx * 1.9, 2.0, 0.4], 0.33, c); });
            ell(g, [0, 4.8, 0], [1.1, 1.7, 0.7], c, 2.4, [10, 8]);
            sph(g, [0, 7.4, 0], 0.9, c, [10, 8]);
            [-1, 1].forEach(function (sx) { sph(g, [sx * 0.33, 7.5, 0.78], 0.14, [0.95, 0.95, 0.95], [6, 5]); });
        },
        computer: function (g, p) {
            Models.box(g, { c: [0, 1.2, 0], s: [3, 1.2, 2], color: [0.45, 0.4, 0.34] });
            Models.box(g, { c: [0, 3.6, -0.2], s: [2.2, 1.8, 1.6], color: [0.78, 0.74, 0.66] });
            Models.box(g, { c: [0, 3.7, 1.45], s: [1.8, 1.4, 0.1], color: [0.12, 0.95, 0.5] });
            sph(g, [0, 3.7, 1.6], 0.55, WHITE, [8, 6]); sph(g, [0, 3.7, 2.0], 0.25, DARK, [6, 5]);
        },
        machine: function (g, p) {
            Models.box(g, { c: [0, 2.6, 0], s: [3.2, 2.6, 2.4], color: [0.46, 0.42, 0.4] });
            Models.box(g, { c: [-4.4, 1.6, 0], s: [1.2, 1.6, 1.6], color: [0.36, 0.34, 0.34] });
            Models.box(g, { c: [4.4, 1.6, 0], s: [1.2, 1.6, 1.6], color: [0.36, 0.34, 0.34] });
            [-1, 0, 1].forEach(function (k) { Models.cylinder(g, { c: [k * 1.7, 3.0, 2.5], r: 0.6, h: 0.35, rot: [Math.PI / 2, 0, 0], color: [0.85, 0.8, 0.6], seg: 12 }); });
            Models.cylinder(g, { c: [0, 5.6, 0], r: 0.9, r2: 1.8, h: 1.2, color: [0.3, 0.3, 0.32], seg: 10 });
        },
        redacted: function (g) {
            Models.box(g, { c: [0, 3.6, 0], s: [2.6, 3.6, 1.0], color: [0.04, 0.04, 0.05] });
            for (var i = 0; i < 5; i++) Models.box(g, { c: [0, 1.5 + i * 1.4, 1.05], s: [2.0, 0.22, 0.05], color: [0.92, 0.92, 0.92] });
        },
        flesh: function (g, p, rr) {
            ell(g, [0, 3.2, 0], [3.4, 3.2, 3.4], [0.72, 0.3, 0.32], 2.1, [16, 12]);
            for (var i = 0; i < 16; i++) { var a = rr() * 6.283, e = rr() * 1.4 - 0.2; ell(g, [Math.cos(a) * Math.cos(e) * 3.2, 3.2 + Math.sin(e) * 3.0, Math.sin(a) * Math.cos(e) * 3.2], [0.7 + rr() * 0.6, 0.6 + rr() * 0.5, 0.7 + rr() * 0.6], [0.82, 0.4, 0.4], 2, [8, 6]); }
        }
    };

    function buildEntity(p) {
        var g = Models.newGeo();
        var rr = W.rng(p.seed ^ 0x77A);
        (BUILDERS[p.arch] || BUILDERS.blob)(g, p, rr);
        return g;
    }
    var entities = {}, entityOrder = [];
    function entityFor(n) {
        var e = entities[n];
        if (e) return e;
        var p = W.scpProfile(n);
        var geo = buildEntity(p);
        e = entities[n] = { geo: geo, p: p };
        entityOrder.push(n);
        if (entityOrder.length > 90) { var old = entityOrder.shift(); R.release(entities[old].geo); delete entities[old]; }
        return e;
    }

    // ---------------------------------------------------------------- стан гравця й камери
    var R = null, canvas = null, tagCanvas = null, tctx = null;
    var sw = 1, sh = 1, dpr = 1;
    var VP = new Float32Array(16), V = new Float32Array(16), P = new Float32Array(16);
    var charModel = null, shadowGeo = null;

    function newPose() { return { ph: 0, hL: 0, kL: 0, hR: 0, kR: 0, sL: 0, eL: 0, sR: 0, eR: 0, az: 0, bob: 0, lean: 0 }; }
    var T = { hL: 0, kL: 0, hR: 0, kR: 0, sL: 0, eL: 0, sR: 0, eR: 0, az: 0, bob: 0, lean: 0 };
    function updatePose(p, mode, speed, dt) {
        T.hL = T.kL = T.hR = T.kR = T.sL = T.eL = T.sR = T.eR = T.az = T.bob = T.lean = 0;
        if (mode === 2) {
            T.sL = T.sR = -2.55; T.az = 0.28;
            T.hL = -0.55; T.kL = 0.9; T.hR = 0.35; T.kR = 0.35;
            T.eL = T.eR = -0.2;
        } else if (mode === 1) {
            var f = clamp(speed / 16, 0.4, 1.15);
            p.ph += dt * (6.2 + 4 * f);
            var s = Math.sin(p.ph), c = Math.cos(p.ph), amp = 0.78 * f;
            T.hL = s * amp; T.hR = -s * amp;
            T.kL = 1.15 * amp * Math.max(0, -c); T.kR = 1.15 * amp * Math.max(0, c);
            T.sL = -s * amp * 0.95; T.sR = s * amp * 0.95;
            T.eL = -0.35 - 0.25 * Math.max(0, -T.sL); T.eR = -0.35 - 0.25 * Math.max(0, -T.sR);
            T.bob = Math.abs(s) * 0.11 * f;
            T.lean = 0.1 * f;
        } else {
            p.ph += dt * 1.8;
            var sw2 = Math.sin(p.ph);
            T.sL = sw2 * 0.05; T.sR = -sw2 * 0.05;
            T.eL = T.eR = -0.12;
            T.bob = (sw2 * 0.5 + 0.5) * 0.03;
        }
        var k = Math.min(1, dt * 18);
        p.hL += (T.hL - p.hL) * k; p.kL += (T.kL - p.kL) * k;
        p.hR += (T.hR - p.hR) * k; p.kR += (T.kR - p.kR) * k;
        p.sL += (T.sL - p.sL) * k; p.eL += (T.eL - p.eL) * k;
        p.sR += (T.sR - p.sR) * k; p.eR += (T.eR - p.eR) * k;
        p.az += (T.az - p.az) * k; p.bob += (T.bob - p.bob) * k; p.lean += (T.lean - p.lean) * k;
    }
    var stk = new Float32Array(16), stackM = [], sp = 0;
    for (var si = 0; si < 10; si++) stackM.push(new Float32Array(16));
    function push() { M.copy(stackM[sp++], stk); }
    function pop() { M.copy(stk, stackM[--sp]); }
    function drawChar(base, p, tint) {
        var D = charModel.dims, parts = charModel.parts;
        M.copy(stk, base);
        push();
        M.translate(stk, 0, p.bob, 0);
        if (p.lean) { M.translate(stk, 0, D.hipY, 0); M.rotateX(stk, -p.lean); M.translate(stk, 0, -D.hipY, 0); }
        R.draw(parts.torso, stk, tint); R.draw(parts.head, stk, tint);
        [[1, p.sL, p.eL], [-1, p.sR, p.eR]].forEach(function (a) {
            push();
            M.translate(stk, a[0] * D.shoulderX, D.shoulderY, 0);
            M.rotateZ(stk, a[0] * p.az); M.rotateX(stk, a[1]);
            R.draw(parts.upperArm, stk, tint);
            M.translate(stk, 0, -D.upperArm, 0); M.rotateX(stk, a[2]);
            R.draw(parts.foreArm, stk, tint);
            pop();
        });
        pop();
        push();
        M.translate(stk, 0, p.bob, 0);
        [[1, p.hL, p.kL], [-1, p.hR, p.kR]].forEach(function (a) {
            push();
            M.translate(stk, a[0] * D.hipX, D.hipY, 0); M.rotateX(stk, a[1]);
            R.draw(parts.thigh, stk, tint);
            M.translate(stk, 0, -D.thigh, 0); M.rotateX(stk, a[2]);
            R.draw(parts.shin, stk, tint);
            pop();
        });
        pop();
    }

    var me = { x: 0, y: 0, z: 0, vy: 0, ry: Math.PI / 2, L: 0, onGround: true, mode: 0, speed: 0, pose: newPose() };
    var cam = { yaw: Math.PI / 2, pitch: -0.1, dist: 11, cur: 11 };
    var input = { sx: 0, sy: 0, jump: false, keys: {} };
    var settings = { invertCamera: false };
    var lamp = false;
    var panelOpen = null;                 // 'dossier' | 'terminal' | 'lift' | null
    var started = false, firstFrameDone = false, myId = -1, myNick = '';
    var hiddenMe = false;

    // ---------------------------------------------------------------- колізії: коло радіуса RADIUS проти коробок, двері — коробки, поки не відчинені
    var nearBoxes = [];
    function doorBox(d) {
        if (d.__box) return d.__box;
        var hw = d.w / 2, ht = d.th / 2;
        d.__box = d.axis === 'x'
            ? { x0: d.x - hw, x1: d.x + hw, z0: d.z - ht, z1: d.z + ht, y0: d.y, y1: d.y + d.h, kind: 'door' }
            : { x0: d.x - ht, x1: d.x + ht, z0: d.z - hw, z1: d.z + hw, y0: d.y, y1: d.y + d.h, kind: 'door' };
        return d.__box;
    }
    function gatherNear(x, z, rad, forCamera) {
        nearBoxes.length = 0;
        for (var i = 0; i < chunkOrder.length; i++) {
            var c = chunks[chunkOrder[i]], d = c.d;
            if (c.L !== me.L || x < d.x0 - rad || x > d.x1 + rad || z < d.z0 - rad || z > d.z1 + rad) continue;
            var list = forCamera ? c.camBoxes : c.boxes, j;
            for (j = 0; j < list.length; j++) {
                var b = list[j];
                if (b.x1 < x - rad || b.x0 > x + rad || b.z1 < z - rad || b.z0 > z + rad) continue;
                nearBoxes.push(b);
            }
            for (j = 0; j < d.doors.length; j++) {
                var st = doorState[d.doors[j].id];
                if (!st || st.t < 0.6) nearBoxes.push(doorBox(d.doors[j]));
            }
        }
        return nearBoxes;
    }
    function pushOut() {
        for (var it = 0; it < 3; it++) {
            var moved = false;
            for (var i = 0; i < nearBoxes.length; i++) {
                var b = nearBoxes[i];
                if (me.y + 0.45 >= b.y1 || me.y + BODY_H <= b.y0) continue;
                var cx = clamp(me.x, b.x0, b.x1), cz = clamp(me.z, b.z0, b.z1);
                var dx = me.x - cx, dz = me.z - cz, d2 = dx * dx + dz * dz;
                if (d2 >= RADIUS * RADIUS) continue;
                moved = true;
                if (d2 > 1e-8) { var dd = Math.sqrt(d2), k = (RADIUS - dd) / dd; me.x += dx * k; me.z += dz * k; }
                else {
                    var l = me.x - b.x0, rr = b.x1 - me.x, tt = me.z - b.z0, bb = b.z1 - me.z, m = Math.min(l, rr, tt, bb);
                    if (m === l) me.x = b.x0 - RADIUS; else if (m === rr) me.x = b.x1 + RADIUS; else if (m === tt) me.z = b.z0 - RADIUS; else me.z = b.z1 + RADIUS;
                }
            }
            if (!moved) break;
        }
    }
    // промінь проти коробки (slab): відстань до входу або -1
    function rayBox(ox, oy, oz, dx, dy, dz, b) {
        var tmin = 0, tmax = 1e9, o = [ox, oy, oz], dd = [dx, dy, dz], lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
        for (var a = 0; a < 3; a++) {
            if (Math.abs(dd[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) return -1; continue; }
            var t1 = (lo[a] - o[a]) / dd[a], t2 = (hi[a] - o[a]) / dd[a];
            if (t1 > t2) { var s = t1; t1 = t2; t2 = s; }
            if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2;
            if (tmin > tmax) return -1;
        }
        return tmin;
    }

    function worldClamp() {
        me.x = clamp(me.x, W.X_MIN + RADIUS, W.X_MAX - RADIUS);
        me.z = clamp(me.z, W.Z_MIN + RADIUS, W.Z_MAX - RADIUS);
    }

    function stepPlayer(dt) {
        var fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), rx = -fz, rz = fx;
        var kx = (input.keys.d || input.keys.arrowright ? 1 : 0) - (input.keys.a || input.keys.arrowleft ? 1 : 0);
        var ky = (input.keys.s || input.keys.arrowdown ? 1 : 0) - (input.keys.w || input.keys.arrowup ? 1 : 0);
        var sx = panelOpen ? 0 : clamp(input.sx + kx, -1, 1), sy = panelOpen ? 0 : clamp(input.sy + ky, -1, 1);
        var mag = Math.sqrt(sx * sx + sy * sy);
        if (mag > 1) { sx /= mag; sy /= mag; mag = 1; }
        var mx = rx * sx - fx * sy, mz = rz * sx - fz * sy;
        var spd = WALK * mag;
        var steps = Math.max(1, Math.ceil(spd * dt / 0.7));
        var sdt = dt / steps;
        for (var s = 0; s < steps; s++) {
            me.x += mx * WALK * sdt; me.z += mz * WALK * sdt;
            gatherNear(me.x, me.z, 6, false);
            pushOut();
        }
        worldClamp();
        if (mag > 0.1) {
            var want = Math.atan2(mx, mz), df = angDiff(want, me.ry);
            me.ry += df * Math.min(1, dt * 14);
        }
        // вертикаль: підлога рівня
        var floor = W.levelY(me.L);
        if (me.onGround && (input.jump || input.keys[' ']) && !panelOpen) { me.vy = JUMP_V; me.onGround = false; }
        me.vy -= GRAV * dt;
        me.y += me.vy * dt;
        if (me.y <= floor) { me.y = floor; me.vy = 0; me.onGround = true; } else if (me.y > floor + 0.02) me.onGround = false;
        me.speed = spd;
        me.mode = !me.onGround ? 2 : (mag > 0.1 ? 1 : 0);
        updatePose(me.pose, me.mode, spd, dt);
    }

    function updateCamera(dt) {
        var tx = me.x, ty = me.y + 3.7, tz = me.z;
        var cp = Math.cos(cam.pitch), dirx = cp * Math.sin(cam.yaw), diry = Math.sin(cam.pitch), dirz = cp * Math.cos(cam.yaw);
        var want = cam.dist;
        if (want > 1.6) {
            // камера не заходить у стіни: проводимо промінь від голови назад
            gatherNear(tx, tz, want + 4, true);
            var best = want + 0.6;
            for (var i = 0; i < nearBoxes.length; i++) {
                var b = nearBoxes[i];
                if (b.y1 < ty - 8 || b.y0 > ty + 8) continue;
                var hit = rayBox(tx, ty, tz, -dirx, -diry, -dirz, b);
                if (hit >= 0 && hit < best) best = hit;
            }
            want = clamp(best - 0.7, 0.4, want);
        }
        cam.cur += (want - cam.cur) * Math.min(1, dt * 18);
        if (want < cam.cur) cam.cur = want;                       // стіна ближче: наближаємось одразу, без «просвічування»
        var first = cam.cur < 1.6;
        hiddenMe = first;
        var ex, ey, ez;
        if (first) { ex = me.x + dirx * 0.35; ey = me.y + 4.5; ez = me.z + dirz * 0.35; M.lookAt(V, ex, ey, ez, ex + dirx, ey + diry, ez + dirz); }
        else { ex = tx - dirx * cam.cur; ey = ty - diry * cam.cur; ez = tz - dirz * cam.cur; M.lookAt(V, ex, ey, ez, tx, ty, tz); }
        // потрібно, щоб камера не опускалась нижче підлоги й не підіймалась над стелею
        eye.x = ex; eye.y = ey; eye.z = ez;
        M.perspective(P, 1.1, sw / sh, 0.25, 800);
        M.mul(VP, P, V);
    }
    var eye = { x: 0, y: 0, z: 0 };

    // ---------------------------------------------------------------- двері: анімація
    function updateDoors(dt) {
        for (var id in doorState) {
            var s = doorState[id];
            if (s.t === s.target) continue;
            var step = dt / DOOR_SECONDS;
            s.t = s.t < s.target ? Math.min(s.target, s.t + step) : Math.max(s.target, s.t - step);
        }
    }

    // ---------------------------------------------------------------- що поруч: кнопка дверей, табличка SCP, термінал, ліфт
    var target = null;
    function scanTarget() {
        var best = null, bd = REACH * REACH;
        var px = me.x, py = me.y + 2.6, pz = me.z;
        for (var i = 0; i < chunkOrder.length; i++) {
            var c = chunks[chunkOrder[i]], d = c.d;
            if (c.L !== me.L || px < d.x0 - REACH - 2 || px > d.x1 + REACH + 2 || pz < d.z0 - REACH - 2 || pz > d.z1 + REACH + 2) continue;
            var j, dx, dy, dz, q;
            for (j = 0; j < d.buttons.length; j++) {
                var b = d.buttons[j];
                dx = b.x - px; dy = b.y - py; dz = b.z - pz; q = dx * dx + dy * dy * 0.5 + dz * dz;
                // кнопку видно лише з того боку стіни, на якому вона стоїть
                if (q < bd && (dx * b.nx + dz * b.nz) < 0.6) { bd = q; best = { type: 'door', id: b.doorId, x: b.x, y: b.y, z: b.z }; }
            }
            for (j = 0; j < d.plates.length; j++) {
                var pl = d.plates[j];
                dx = pl.x - px; dy = pl.y - py; dz = pl.z - pz; q = dx * dx + dy * dy * 0.5 + dz * dz;
                if (q < bd && (dx * 0 + dz * pl.nz) < 0.6) { bd = q; best = { type: 'plate', n: pl.n, x: pl.x, y: pl.y, z: pl.z }; }
            }
            for (j = 0; j < d.kiosks.length; j++) {
                var k = d.kiosks[j];
                dx = k.x - px; dy = (k.y + 2.5) - py; dz = k.z - pz; q = dx * dx + dy * dy * 0.5 + dz * dz;
                if (q < bd) { bd = q; best = { type: k.kind, x: k.x, y: k.y + 2.5, z: k.z }; }
            }
        }
        target = best;
        return best;
    }

    // ---------------------------------------------------------------- інші гравці
    var remotes = {}, hiddenIds = {}, rosterNicks = {};
    function addRemote(id, nick) {
        var r = remotes[id];
        if (!r) { r = remotes[id] = { id: id, nick: nick || '', x: 0, y: 0, z: 0, ry: 0, tx: 0, ty: 0, tz: 0, try_: 0, a: 0, pose: newPose(), mode: 0, speed: 0, fresh: true, last: nowMs() }; }
        if (nick) r.nick = nick;
        return r;
    }
    function updateRemotes(dt) {
        for (var id in remotes) {
            var r = remotes[id];
            if (r.fresh) continue;
            var k = Math.min(1, dt * 11);
            var ox = r.x, oz = r.z;
            r.x += (r.tx - r.x) * k; r.y += (r.ty - r.y) * k; r.z += (r.tz - r.z) * k;
            r.ry += angDiff(r.try_, r.ry) * k;
            var sp = Math.sqrt((r.x - ox) * (r.x - ox) + (r.z - oz) * (r.z - oz)) / Math.max(dt, 0.001);
            r.speed += (sp - r.speed) * Math.min(1, dt * 8);
            r.mode = r.a === 2 ? 2 : (r.speed > 1.5 ? 1 : 0);
            updatePose(r.pose, r.mode, r.speed, dt);
        }
    }

    // ---------------------------------------------------------------- малювання кадру
    var mm = new Float32Array(16);
    var DOOR_TINT = [0.5, 0.55, 0.63], GATE_TINT = [0.42, 0.47, 0.56];
    var LED_ON = [0.2, 1.0, 0.4], LED_OFF = [1.0, 0.18, 0.15];
    var timeSec = 0;
    var ENT_SCALE = { tall: 1.05, plague: 1.3, statue: 1.25, humanoid: 1.3, lizard: 1.3, beast: 1.4, spider: 1.4, crystal: 1.3, redacted: 1.3 };

    function drawScene() {
        var fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), far = TIER_CFG.fogFar + 40, i, j;
        var vis = [];
        for (i = 0; i < chunkOrder.length; i++) {
            var c = chunks[chunkOrder[i]];
            if (c.L !== me.L) continue;
            var dx = c.midX - eye.x, dz = c.midZ - eye.z, dist = Math.sqrt(dx * dx + dz * dz);
            if (dist - c.rad > far) continue;
            if (dx * fx + dz * fz < -c.rad - 30 && dist > c.rad + 40) continue;        // позаду камери
            vis.push(c);
        }
        // 1) непрозоре: стіни, підлоги, стелі
        for (i = 0; i < vis.length; i++) for (j = 0; j < vis[i].solid.length; j++) R.draw(vis[i].solid[j], null, null, false, 1);
        // 2) двері-панелі
        for (i = 0; i < vis.length; i++) {
            var doors = vis[i].d.doors;
            for (j = 0; j < doors.length; j++) {
                var d = doors[j];
                var ddx = d.x - eye.x, ddz = d.z - eye.z;
                if (ddx * ddx + ddz * ddz > 200 * 200) continue;
                var st = doorState[d.id], off = (st ? st.t : 0) * (d.h + 0.3);
                M.ident(mm); M.translate(mm, d.x, d.y + d.h / 2 + off, d.z);
                if (d.axis === 'x') M.scale(mm, d.w, d.h, d.th); else M.scale(mm, d.th, d.h, d.w);
                R.draw(UNIT, mm, d.kind === 'gate' ? GATE_TINT : DOOR_TINT, false, 1);
            }
        }
        // 3) SCP у камерах
        var entD = TIER_CFG.ent;
        for (i = 0; i < vis.length; i++) {
            var cells = vis[i].d.cells;
            for (j = 0; j < cells.length; j++) {
                var cl = cells[j], ex = cl.x - eye.x, ez = cl.z - eye.z;
                if (ex * ex + ez * ez > entD * entD) continue;
                var ent = entityFor(cl.n), p = ent.p;
                var ph = timeSec * p.speed + cl.n;
                var bob = (p.arch === 'orbs' || p.arch === 'mask') ? Math.sin(ph) * 0.5 : Math.sin(ph) * 0.12;
                var spin = (p.arch === 'orbs' || p.arch === 'eyes' || p.arch === 'cube') ? timeSec * p.speed * 0.5 : Math.sin(ph * 0.7) * 0.18;
                var shake = p.cls >= 2 ? Math.sin(timeSec * 31 + cl.n) * 0.05 : 0;
                M.ident(mm); M.translate(mm, cl.x + shake, cl.y + bob, cl.z); M.rotateY(mm, cl.ry + spin);
                var es = (ENT_SCALE[p.arch] || 1.35) * (p.curated ? 1 : p.scale);        // моделі збільшено, щоб заповнювати велику камеру
                M.scale(mm, es, es, es);
                R.draw(ent.geo, mm, null, false, 1);
            }
        }
        // 4) гравці
        function shadowAt(x, y, z) { M.ident(mm); M.translate(mm, x, y + 0.06, z); R.draw(shadowGeo, mm, null, true, 0.38); }
        for (var id in remotes) {
            var r = remotes[id];
            if (r.fresh || hiddenIds[id]) continue;
            if (Math.abs(r.y - me.y) > 25) continue;
            var rdx = r.x - eye.x, rdz = r.z - eye.z;
            if (rdx * rdx + rdz * rdz > 240 * 240) continue;
            M.ident(mm); M.translate(mm, r.x, r.y, r.z); M.rotateY(mm, r.ry);
            drawChar(mm, r.pose, null);
        }
        if (!hiddenMe) { M.ident(mm); M.translate(mm, me.x, me.y, me.z); M.rotateY(mm, me.ry); drawChar(mm, me.pose, null); }
        // 5) світні об'єкти (лампи, екрани, зелені кнопки) — без освітлення
        for (i = 0; i < vis.length; i++) for (j = 0; j < vis[i].light.length; j++) R.draw(vis[i].light[j], null, null, true, 1);
        // індикатори стану дверей над кнопками: червоний — зачинено, зелений — відчинено
        for (i = 0; i < vis.length; i++) {
            var bl = vis[i].d.buttons;
            for (j = 0; j < bl.length; j++) {
                var b = bl[j], bx2 = b.x - eye.x, bz2 = b.z - eye.z;
                if (bx2 * bx2 + bz2 * bz2 > 90 * 90) continue;
                var s2 = doorState[b.doorId];
                M.ident(mm); M.translate(mm, b.x + b.nx * 0.1, b.y + 1.5, b.z + b.nz * 0.1); M.scale(mm, 0.55, 0.55, 0.55);
                R.draw(UNIT, mm, (s2 && s2.target) ? LED_ON : LED_OFF, true, 1);
            }
        }
        // 6) тіні-плями й скло (прозоре)
        R.blend(true);
        for (var id2 in remotes) { var r2 = remotes[id2]; if (!r2.fresh && !hiddenIds[id2] && Math.abs(r2.y - me.y) < 25) shadowAt(r2.x, r2.y, r2.z); }
        if (!hiddenMe) shadowAt(me.x, me.y, me.z);
        for (i = 0; i < vis.length; i++) for (j = 0; j < vis[i].glass.length; j++) R.draw(vis[i].glass[j], null, null, false, 0.28);
        R.blend(false);
    }

    // ---------------------------------------------------------------- написи над об'єктами (2D-шар поверх 3D)
    var proj = [0, 0, 0];
    function project(x, y, z) {
        var m = VP, cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (cw <= 0.3) return false;
        proj[0] = (cx / cw * 0.5 + 0.5) * sw; proj[1] = (1 - (cy / cw * 0.5 + 0.5)) * sh; proj[2] = cw;
        return true;
    }
    function drawLabel(text, x, y, size, color, bg) {
        tctx.font = '700 ' + size + 'px system-ui, -apple-system, Roboto, sans-serif';
        var w = tctx.measureText(text).width + size * 0.9, h = size * 1.55;
        tctx.fillStyle = bg || 'rgba(8,10,16,0.62)';
        var rx = x - w / 2, ry = y - h / 2, rad = h / 2;
        tctx.beginPath(); tctx.moveTo(rx + rad, ry); tctx.arcTo(rx + w, ry, rx + w, ry + h, rad); tctx.arcTo(rx + w, ry + h, rx, ry + h, rad); tctx.arcTo(rx, ry + h, rx, ry, rad); tctx.arcTo(rx, ry, rx + w, ry, rad); tctx.fill();
        tctx.fillStyle = color || '#fff'; tctx.textAlign = 'center'; tctx.textBaseline = 'middle';
        tctx.fillText(text, x, y + size * 0.04);
    }
    function drawTags() {
        tctx.clearRect(0, 0, sw, sh);
        var base = Math.max(12, Math.round(sh * 0.026)), i, j;
        for (i = 0; i < chunkOrder.length; i++) {
            var c = chunks[chunkOrder[i]];
            if (c.L !== me.L) continue;
            var d = c.d, ddx = Math.max(d.x0 - eye.x, 0, eye.x - d.x1), ddz = Math.max(d.z0 - eye.z, 0, eye.z - d.z1);
            if (ddx * ddx + ddz * ddz > 40 * 40) continue;
            for (j = 0; j < d.plates.length; j++) {
                var pl = d.plates[j], dx = pl.x - eye.x, dz = pl.z - eye.z;
                if (dx * dx + dz * dz > 34 * 34 || (eye.z - pl.z) * pl.nz < 0) continue;
                if (!project(pl.x, pl.y + 3.2, pl.z)) continue;
                var prof = W.scpProfile(pl.n), cc = prof.classColor, col = 'rgb(' + Math.round(cc[0] * 255) + ',' + Math.round(cc[1] * 255) + ',' + Math.round(cc[2] * 255) + ')';
                drawLabel('SCP-' + W.pad(pl.n), proj[0], proj[1], base, col);
            }
            for (j = 0; j < d.kiosks.length; j++) {
                var k = d.kiosks[j], kx = k.x - eye.x, kz = k.z - eye.z;
                if (kx * kx + kz * kz > 60 * 60) continue;
                if (!project(k.x, k.y + 5.4, k.z)) continue;
                drawLabel(k.kind === 'index' ? t('term_title') : t('lift_title'), proj[0], proj[1], base, k.kind === 'index' ? '#7fe0ff' : '#8dffb0');
            }
        }
        for (var id in remotes) {
            var r = remotes[id];
            if (r.fresh || hiddenIds[id] || !r.nick || Math.abs(r.y - me.y) > 25) continue;
            var rx = r.x - eye.x, rz = r.z - eye.z;
            if (rx * rx + rz * rz > 70 * 70) continue;
            if (project(r.x, r.y + 6.2, r.z)) drawLabel(r.nick, proj[0], proj[1], base * 0.9, '#fff');
        }
        if (!hiddenMe && myNick && project(me.x, me.y + 6.2, me.z)) drawLabel(myNick, proj[0], proj[1], base * 0.9, '#fff');
    }

    // ---------------------------------------------------------------- вікна: досьє, термінал «Індекс SCP», ліфт
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function rgb(c) { return 'rgb(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ')'; }
    function releaseInput() { input.sx = 0; input.sy = 0; input.jump = false; input.keys = {}; $('knob').style.transform = ''; stickId = null; }
    function showPanel(name) {
        ['dossier', 'terminal', 'lift'].forEach(function (p) { $(p).classList.toggle('hidden', p !== name); });
        panelOpen = name; releaseInput();
    }
    function closePanel() { ['dossier', 'terminal', 'lift'].forEach(function (p) { $(p).classList.add('hidden'); }); panelOpen = null; }

    function openDossier(n) {
        var d = W.dossier(n, lang), c = W.cellOf(n);
        if (!d || !c) return;
        var L = d.labels;
        var h = '<div class="row"><h2>' + esc(d.id) + '</h2><button class="x" id="pclose">\u00d7</button></div>' +
            '<div style="margin-top:6px"><span class="chip" style="background:' + rgb(d.classColor) + '">' + esc(d.clsName) + '</span></div>' +
            '<div class="nm">' + esc(d.name) + '</div>' +
            '<div class="lbl">' + esc(t('place')) + '</div><div class="txt">' + esc(t('level') + ' ' + (c.L + 1) + ' \u00b7 ' + t('sector') + ' ' + (c.s + 1) + ' \u00b7 ' + t('row') + ' ' + (c.r + 1)) + '</div>' +
            '<div class="lbl">' + esc(L.description) + '</div><div class="txt">' + esc(d.description) + '</div>' +
            '<div class="lbl">' + esc(L.containment) + '</div><div class="txt">' + esc(d.containment) + '</div>' +
            '<div class="lbl">' + esc(L.hazard) + '</div><div class="txt">' + esc(d.hazard) + '</div>';
        $('dossierCard').innerHTML = h;
        $('pclose').addEventListener('click', closePanel);
        showPanel('dossier');
    }

    var termVal = '';
    function openTerminal() {
        termVal = '';
        var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'G'];
        var h = '<div class="row"><h2>' + esc(t('term_title')) + '</h2><button class="x" id="pclose">\u00d7</button></div>' +
            '<div class="hint" style="text-align:left;margin-top:4px">' + esc(t('term_hint')) + '</div>' +
            '<div class="disp" id="tdisp">_</div><div class="pad">' +
            keys.map(function (k) { return '<button class="btn' + (k === 'G' ? ' go' : (k === 'C' ? ' cl' : '')) + '" data-k="' + k + '">' + (k === 'G' ? '\u2713' : (k === 'C' ? '\u2190' : k)) + '</button>'; }).join('') +
            '</div><div class="row" style="margin-top:10px"><button class="btn ghost" id="trand" style="flex:1">' + esc(t('term_rand')) + '</button></div><div class="hint" id="thint"></div>';
        $('terminalCard').innerHTML = h;
        $('pclose').addEventListener('click', closePanel);
        var disp = $('tdisp'), hint = $('thint');
        function refresh() { disp.textContent = termVal ? 'SCP-' + termVal : '_'; }
        function go(n) {
            if (!(n >= 1 && n <= C.TOTAL)) { hint.textContent = t('term_bad'); return; }
            hint.textContent = t('term_going');
            rpc('scp_teleport', { kind: 'cell', n: n }, function (res) {
                if (res && res.success) { applyTeleport(res); closePanel(); toast(t('teleported') + ': SCP-' + W.pad(n)); }
                else hint.textContent = res && res.code === 'rate' ? t('term_wait') : (res && res.code === 'bad_number' ? t('term_bad') : t('net_wait'));
            });
        }
        $('terminalCard').querySelectorAll('.pad .btn').forEach(function (b) {
            b.addEventListener('click', function () {
                var k = b.getAttribute('data-k');
                hint.textContent = '';
                if (k === 'C') termVal = termVal.slice(0, -1);
                else if (k === 'G') { go(parseInt(termVal, 10)); return; }
                else if (termVal.length < 6) termVal += k;
                refresh();
            });
        });
        $('trand').addEventListener('click', function () { var n = 1 + Math.floor(Math.random() * C.TOTAL); termVal = String(n); refresh(); go(n); });
        showPanel('terminal');
    }

    function openLift() {
        var h = '<div class="row"><h2>' + esc(t('lift_title')) + '</h2><button class="x" id="pclose">\u00d7</button></div>' +
            '<div class="hint" style="text-align:left;margin-top:4px">' + esc(t('lift_hint')) + '</div><div class="lifts">';
        for (var L = 0; L < C.LEVELS; L++) h += '<button class="btn' + (L === me.L ? ' cur' : '') + '" data-l="' + L + '">' + (L + 1) + '</button>';
        h += '</div><div class="hint" id="lhint">' + esc(t('lift_cur') + ': ' + (me.L + 1)) + '</div>';
        $('liftCard').innerHTML = h;
        $('pclose').addEventListener('click', closePanel);
        $('liftCard').querySelectorAll('.lifts .btn').forEach(function (b) {
            b.addEventListener('click', function () {
                var L = parseInt(b.getAttribute('data-l'), 10), hint = $('lhint');
                if (L === me.L) return;
                hint.textContent = t('term_going');
                rpc('scp_teleport', { kind: 'lift', level: L }, function (res) {
                    if (res && res.success) { applyTeleport(res); closePanel(); toast(t('level') + ' ' + (L + 1)); }
                    else hint.textContent = res && res.code === 'too_far' ? t('lift_far') : (res && res.code === 'rate' ? t('term_wait') : t('net_wait'));
                });
            });
        });
        showPanel('lift');
    }

    var toastTimer = 0;
    function toast(text) {
        var el = $('toast'); el.textContent = text; el.classList.remove('hidden');
        clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 2200);
    }

    // ---------------------------------------------------------------- телепорт, двері, дії
    function applyTeleport(res) {
        me.x = +res.x; me.y = +res.y; me.z = +res.z; me.vy = 0; me.onGround = true;
        if (isFinite(+res.ry)) { me.ry = +res.ry; cam.yaw = me.ry; }
        me.L = res.level !== undefined ? res.level | 0 : W.levelAt(me.y);
        updateChunks(14);
        lastSent = '';
    }
    function toggleDoor(id) {
        rpc('scp_door_toggle', { id: id }, function (res) {
            if (res && res.success) { setDoor(res.id, res.open); }
            else if (res && res.code === 'too_far') toast(t('go_far'));
            else if (res && res.code !== 'rate') toast(t('net_wait'));
        });
    }
    function interact() {
        if (panelOpen || !target) return;
        if (target.type === 'door') toggleDoor(target.id);
        else if (target.type === 'plate') openDossier(target.n);
        else if (target.type === 'index') openTerminal();
        else if (target.type === 'lift') openLift();
    }

    var rpcSeq = 0, rpcPending = {};
    function rpc(ev, payload, cb) {
        if (N.rpc) {
            var id = ++rpcSeq;
            rpcPending[id] = { cb: cb, at: Date.now() };
            try { N.rpc(ev, JSON.stringify(payload || {}), id); } catch (e) { delete rpcPending[id]; if (cb) cb(null); }
        } else standaloneRpc(ev, payload || {}, cb);
    }
    function rpcSweep() {
        var now = Date.now();
        for (var k in rpcPending) if (now - rpcPending[k].at > 8000) { var cb = rpcPending[k].cb; delete rpcPending[k]; if (cb) cb({ success: false, code: 'timeout' }); }
    }
    // Без застосунку й мосту (лише локальна перевірка): ті самі правила, що на сервері
    function standaloneRpc(ev, p, cb) {
        setTimeout(function () {
            var res;
            if (ev === 'scp_door_toggle') {
                var info = W.doorInfo(p.id);
                if (!info) res = { success: false, code: 'bad_id' };
                else { var open = !doorSt(p.id).target; res = { success: true, id: p.id, open: open }; }
            } else if (ev === 'scp_teleport') {
                var tg = null;
                if (p.kind === 'cell') tg = W.cellFront(p.n); else if (p.kind === 'lift') tg = W.liftTarget(p.level, me.x, me.z); else if (p.kind === 'spawn') tg = W.spawnPoint();
                res = tg ? { success: true, x: tg.x, y: tg.y, z: tg.z, ry: tg.ry, level: tg.L } : { success: false, code: 'bad_target' };
            } else res = { success: false, code: 'unknown' };
            if (cb) cb(res);
        }, 30);
    }

    // ---------------------------------------------------------------- HUD
    var hudT = 0, lastPrompt = '';
    function updateHud(dt) {
        var act = $('act'), pr = $('prompt');
        var txt = '';
        if (target && !panelOpen) {
            if (target.type === 'door') { var s = doorState[target.id]; txt = (s && s.target) ? t('act_close') : t('act_open'); }
            else if (target.type === 'plate') txt = t('act_read') + ': SCP-' + W.pad(target.n);
            else if (target.type === 'index') txt = t('act_index');
            else if (target.type === 'lift') txt = t('act_lift');
        }
        act.classList.toggle('on', !!txt);
        if (txt !== lastPrompt) { lastPrompt = txt; pr.textContent = txt; pr.classList.toggle('hidden', !txt); }
        hudT += dt;
        if (hudT > 0.3) {
            hudT = 0;
            var loc = W.locate(me.x, me.y, me.z), s2;
            if (me.L === 0 && Math.abs(me.x) < 20 && Math.abs(me.z) < 40) s2 = t('lobby');
            else {
                s2 = t('level') + ' ' + (me.L + 1);
                if (loc.s >= 0) s2 += ' \u00b7 ' + t('sector') + ' ' + (loc.s + 1); else if (loc.h >= 0) s2 += ' \u00b7 ' + t('hub') + ' ' + (loc.h + 1);
                if (loc.r >= 0) s2 += ' \u00b7 ' + t('row') + ' ' + (loc.r + 1);
                if (loc.s >= 0 && loc.n) s2 += ' \u00b7 ' + t('near') + ' SCP-' + W.pad(loc.n);
            }
            var el = $('loc'); if (el.textContent !== s2) el.textContent = s2;
            el.classList.remove('hidden');
        }
    }

    // ---------------------------------------------------------------- надсилання стану серверу
    var lastSent = '', lastSendAt = 0;
    function sendState(force) {
        var tnow = nowMs();
        if (!force && tnow - lastSendAt < SEND_EVERY_MS) return;
        var r2 = function (v) { return Math.round(v * 100) / 100; };
        var json = JSON.stringify({ x: r2(me.x), y: r2(me.y), z: r2(me.z), ry: r2(me.ry), a: me.mode, d: 0 });
        if (json === lastSent && tnow - lastSendAt < 1000) return;
        lastSent = json; lastSendAt = tnow;
        if (N.sendState) call(N.sendState, json);
    }

    // ---------------------------------------------------------------- головний цикл
    var lastTs = 0;
    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, TIER_CFG.dpr);
        sw = Math.max(2, Math.floor(window.innerWidth * dpr)); sh = Math.max(2, Math.floor(window.innerHeight * dpr));
        canvas.width = sw; canvas.height = sh; tagCanvas.width = sw; tagCanvas.height = sh;
    }
    function frame(ts) {
        window.requestAnimationFrame(frame);
        var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        if (!started || !R) return;
        timeSec += dt;
        updateDoors(dt);
        stepPlayer(dt);
        updateRemotes(dt);
        updateChunks(chunkOrder.length < 6 ? 12 : 2);
        updateCamera(dt);
        scanTarget();
        updateHud(dt);
        sendState(false);
        rpcSweep();
        R.setLamp(lamp ? 1.25 : 0.5);
        R.begin(VP, [eye.x, eye.y, eye.z], sw, sh);
        drawScene();
        drawTags();
        if (!firstFrameDone) { firstFrameDone = true; call(N.started); nlog('перший кадр намальовано'); }
    }

    // ---------------------------------------------------------------- вхід гравця в гру (відповідь сервера на blox_game_join)
    function begin(data, resync) {
        data = data || {};
        myId = data.id; myNick = data.nick || '';
        var doors = data.scpDoors || [];
        var open = {};
        for (var i = 0; i < doors.length; i++) { open[doors[i]] = 1; setDoor(doors[i], true, !started); }
        for (var id in doorState) if (!open[id] && doorState[id].target) setDoor(id, false, !started);
        // ростер
        var players = data.players || [];
        var seen = {};
        for (var k = 0; k < players.length; k++) { var p = players[k]; if (!p || p.id === myId) continue; seen[p.id] = true; addRemote(p.id, p.nick); }
        for (var rid in remotes) if (!seen[rid]) delete remotes[rid];
        if (resync && started) return;
        var y = isFinite(+data.y) ? +data.y : 0, x = isFinite(+data.x) ? +data.x : 0, z = isFinite(+data.z) ? +data.z : 0;
        me.L = W.levelAt(y);
        me.x = x; me.z = z; me.y = Math.max(W.levelY(me.L), y); me.vy = 0; me.onGround = me.y <= W.levelY(me.L) + 0.05;
        if (isFinite(+data.ry)) { me.ry = +data.ry; }
        cam.yaw = me.ry;
        started = true;
        lastSent = '';
        sendState(true);
        nlog('вхід у лабораторію: id=' + myId + ' рівень ' + (me.L + 1) + ' (' + Math.round(me.x) + ', ' + Math.round(me.z) + '), гравців ' + players.length);
    }

    window.KishkaGame = {
        config: function (c) {
            if (!c) return;
            if (c.lang && TX[c.lang]) lang = c.lang;
            if (c.invertCamera !== undefined) settings.invertCamera = !!c.invertCamera;
        },
        start: function (data) { begin(data, false); },
        resync: function (data) { begin(data, true); },
        roster: function (data) {
            var list = (data && data.players) || [], seen = {};
            for (var i = 0; i < list.length; i++) { var p = list[i]; if (!p || p.id === myId) continue; seen[p.id] = true; addRemote(p.id, p.nick); }
            for (var rid in remotes) if (!seen[rid]) delete remotes[rid];
        },
        tick: function (arr) {
            if (!arr) return;
            for (var i = 0; i < arr.length; i++) {
                var a = arr[i];
                if (!a || a[0] === myId) continue;
                var r = remotes[a[0]] || addRemote(a[0], '');
                r.tx = +a[1]; r.ty = +a[2]; r.tz = +a[3]; r.try_ = +a[4]; r.a = a[5] | 0; r.last = nowMs();
                if (r.fresh) { r.x = r.tx; r.y = r.ty; r.z = r.tz; r.ry = r.try_; r.fresh = false; }
            }
        },
        respawn: function (data) {
            var tg = W.spawnPoint();
            applyTeleport({ x: data && isFinite(+data.x) ? +data.x : tg.x, y: tg.y, z: data && isFinite(+data.z) ? +data.z : tg.z, ry: data && isFinite(+data.ry) ? +data.ry : tg.ry, level: 0 });
            closePanel(); releaseInput();
            toast(t('respawned'));
        },
        lookAt: function (id) {
            var r = remotes[id];
            if (!r) return;
            cam.yaw = Math.atan2(r.x - me.x, r.z - me.z);
        },
        hidePlayer: function (id, hidden) { if (hidden) hiddenIds[id] = true; else delete hiddenIds[id]; },
        serverEvent: function (name, data) {
            if (name === 'scp_door' && data && typeof data.id === 'string') setDoor(data.id, !!data.open);
        },
        rpcResult: function (id, res) {
            var p = rpcPending[id];
            if (!p) return;
            delete rpcPending[id];
            if (typeof res === 'string') { try { res = JSON.parse(res); } catch (e) { res = null; } }
            if (p.cb) p.cb(res || null);
        },
        // потрібно лише тестам і діагностиці
        carResult: function () { }, cars: function () { }, carTick: function () { }
    };

    // ---------------------------------------------------------------- керування
    var stickId = null, stickRect = null;
    function bindInput() {
        var stick = $('stick'), knob = $('knob');
        function stickMove(e) {
            var r = stickRect, cx = r.left + r.width / 2, cy = r.top + r.height / 2, rad = r.width / 2;
            var dx = e.clientX - cx, dy = e.clientY - cy, m = Math.sqrt(dx * dx + dy * dy), k = m > rad ? rad / m : 1;
            knob.style.transform = 'translate(' + (dx * k) + 'px,' + (dy * k) + 'px)';
            input.sx = dx * k / rad; input.sy = dy * k / rad;
            if (Math.abs(input.sx) < 0.12) input.sx = 0; if (Math.abs(input.sy) < 0.12) input.sy = 0;
        }
        stick.addEventListener('pointerdown', function (e) { stickId = e.pointerId; stickRect = stick.getBoundingClientRect(); try { stick.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } stickMove(e); e.preventDefault(); });
        stick.addEventListener('pointermove', function (e) { if (e.pointerId === stickId) { stickMove(e); e.preventDefault(); } });
        function stickEnd(e) { if (e.pointerId !== stickId) return; stickId = null; input.sx = 0; input.sy = 0; knob.style.transform = ''; }
        stick.addEventListener('pointerup', stickEnd); stick.addEventListener('pointercancel', stickEnd);
        function hold(el, on, off) {
            el.addEventListener('pointerdown', function (e) { el.classList.add('down'); on(); try { el.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } e.preventDefault(); });
            var up = function () { el.classList.remove('down'); if (off) off(); };
            el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
        }
        hold($('jump'), function () { input.jump = true; }, function () { input.jump = false; });
        hold($('act'), function () { interact(); });
        hold($('lamp'), function () { lamp = !lamp; $('lamp').classList.toggle('on', lamp); });
        // камера: палець / миша по екрану; два пальці — масштаб
        var ptrs = {}, pinch = 0;
        canvas.addEventListener('pointerdown', function (e) {
            if (panelOpen) return;
            ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
            try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
            var ids = Object.keys(ptrs);
            if (ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
        });
        canvas.addEventListener('pointermove', function (e) {
            var p = ptrs[e.pointerId];
            if (!p || panelOpen) return;
            var dx = e.clientX - p.x, dy = e.clientY - p.y;
            p.x = e.clientX; p.y = e.clientY;
            var ids = Object.keys(ptrs);
            if (ids.length >= 2) {
                var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
                if (pinch > 0) cam.dist = clamp(cam.dist * (pinch / Math.max(d, 1)), 0.5, 30);
                pinch = d;
            } else {
                cam.yaw -= dx * 0.0058;
                cam.pitch = clamp(cam.pitch + (settings.invertCamera ? dy : -dy) * 0.0048, -1.25, 1.25);
            }
        });
        function ptrEnd(e) { delete ptrs[e.pointerId]; pinch = 0; }
        canvas.addEventListener('pointerup', ptrEnd); canvas.addEventListener('pointercancel', ptrEnd);
        canvas.addEventListener('wheel', function (e) { if (panelOpen) return; cam.dist = clamp(cam.dist * (1 + e.deltaY * 0.0012), 0.5, 30); e.preventDefault(); }, { passive: false });
        canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        window.addEventListener('keydown', function (e) {
            var k = (e.key || '').toLowerCase();
            if (k === 'escape') { closePanel(); return; }
            if (panelOpen) return;
            if (k === 'e') { interact(); return; }
            if (k === 'f') { lamp = !lamp; $('lamp').classList.toggle('on', lamp); return; }
            if (k === ' ' || k.indexOf('arrow') === 0) e.preventDefault();
            input.keys[k] = true;
        });
        window.addEventListener('keyup', function (e) { input.keys[(e.key || '').toLowerCase()] = false; });
        window.addEventListener('blur', releaseInput);
        window.addEventListener('resize', resize);
        window.addEventListener('orientationchange', function () { setTimeout(resize, 150); });
    }

    function boot() {
        canvas = $('c'); tagCanvas = $('tags'); tctx = tagCanvas.getContext('2d');
        resize();
        try { R = createRenderer(canvas, { aa: TIER_CFG.aa, fogNear: Math.round(TIER_CFG.fogFar * 0.3), fogFar: TIER_CFG.fogFar }); }
        catch (e) { nfail('webgl', e && e.message); return; }
        var ch = Models.buildCharacter();
        charModel = { dims: ch.dims, parts: ch.parts };
        shadowGeo = Models.newGeo();
        Models.cylinder(shadowGeo, { c: [0, 0, 0], r: 1.35, h: 0.04, color: [0, 0, 0], seg: 16 });
        bindInput();
        canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); started = false; nlog('WebGL-контекст втрачено'); }, false);
        canvas.addEventListener('webglcontextrestored', function () {
            try {
                R = createRenderer(canvas, { aa: TIER_CFG.aa, fogNear: Math.round(TIER_CFG.fogFar * 0.3), fogFar: TIER_CFG.fogFar });
                for (var k in chunks) freeChunk(chunks[k]);
                chunks = {}; chunkOrder = []; entities = {}; entityOrder = [];
                started = true; nlog('WebGL-контекст відновлено');
            } catch (e2) { nfail('webgl', 'не вдалося відновити: ' + (e2 && e2.message)); }
        }, false);
        nlog('SCP: Laboratory запущено, якість ' + TIER);
        window.requestAnimationFrame(frame);
        call(N.ready);
        if (standalone) {
            setTimeout(function () { if (!started) window.KishkaGame.start({ id: 1, nick: offlineNick(), x: 0, y: 1, z: 0, players: [], scpDoors: [] }); }, 50);
        }
    }

    window.ScpGameDebug = {
        me: me, cam: cam, chunks: function () { return chunks; }, doorState: doorState, remotes: remotes,
        target: function () { return target; }, interact: interact, openDossier: openDossier, openTerminal: openTerminal, openLift: openLift, closePanel: closePanel,
        applyTeleport: applyTeleport, entityFor: entityFor, tier: TIER, setLang: function (l) { lang = l; }, rpc: rpc, setDoor: setDoor, stats: function () { return { chunks: chunkOrder.length, entities: entityOrder.length, sw: sw, sh: sh }; }
    };

    boot();
})();
