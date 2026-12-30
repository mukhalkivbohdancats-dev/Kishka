// KishkaBlox — вкладка веб-месенджера. Це НЕ окремий сайт: той самий каркас, ті самі кольори й та сама розкладка, що у вкладці KishkaBlox
// застосунку Android (app/src/main/java/com/kishka/messenger/Kishkabloxtab.kt): вхід / створення акаунта за ніком і паролем, меню зліва
// (Головна, Ще), аватарка з ніком, «Додати друзів», сірі кружки друзів, запити в друзі, плитки ігор, сторінка гри з синьою кнопкою.
// Акаунт KishkaBlox прив'язаний до акаунта Kishka, у який ви ввійшли (так само, як у застосунку) — окремого входу на сайті немає.
// Ті самі події сервера (blox_status, blox_register, blox_login, blox_search, blox_add_friend, blox_respond, blox_delete_friend, blox_logout),
// ті самі тексти (uk / ru / en). Файли ігор беруться з тієї ж папки blox_game/ репозиторію, що й у застосунку, тому версія гри однакова.
(function () {
    'use strict';
    var S = {
 "uk": {
  "tab": "KishkaBlox",
  "home": "Головна",
  "more": "Ще",
  "logout": "Вийти",
  "logout_title": "Ви впевнені?",
  "logout_text": "Ви вийдете з акаунта KishkaBlox.",
  "yes": "Так",
  "no": "Ні",
  "add_friends": "Додати друзів",
  "add_friend": "Додати в друзі",
  "request_sent": "Запит надіслано",
  "accept_request": "Прийняти запит у друзі?",
  "accept": "Прийняти",
  "reject": "Відхилити",
  "delete_friend": "Видалити друга",
  "retry": "Повторити",
  "login_title": "Вхід у KishkaBlox",
  "register_title": "Створити акаунт KishkaBlox",
  "nick": "Нікнейм",
  "nick_hint": "3-20 символів: літери, цифри, підкреслення",
  "password": "Пароль",
  "password_hint": "Мінімум 6 символів, будь-який",
  "login_btn": "Увійти",
  "register_btn": "Створити акаунт",
  "to_register": "Немає акаунта? Створити",
  "to_login": "Вже є акаунт? Увійти",
  "err_bad_nick": "Нікнейм має бути від 3 до 20 символів: лише літери, цифри та підкреслення",
  "err_bad_password": "Пароль має містити щонайменше 6 символів",
  "err_taken": "Цей нікнейм уже зайнятий. Оберіть інший",
  "err_has_account": "У цього акаунта Kishka вже є акаунт KishkaBlox",
  "err_not_found": "Акаунта з таким нікнеймом немає",
  "err_wrong_password": "Неправильний нікнейм або пароль",
  "err_too_many": "Забагато невдалих спроб. Спробуйте за кілька хвилин",
  "err_error": "Не вдалося виконати. Перевірте інтернет і спробуйте ще раз",
  "err_empty": "Введіть нікнейм і пароль",
  "join_not_logged_in": "Ви не ввійшли в акаунт KishkaBlox.",
  "joining": "Приєднання до гри"
 },
 "ru": {
  "tab": "KishkaBlox",
  "home": "Главная",
  "more": "Ещё",
  "logout": "Выйти",
  "logout_title": "Вы уверены?",
  "logout_text": "Вы выйдете из аккаунта KishkaBlox.",
  "yes": "Да",
  "no": "Нет",
  "add_friends": "Добавить друзей",
  "add_friend": "Добавить в друзья",
  "request_sent": "Запрос отправлен",
  "accept_request": "Принять запрос в друзья?",
  "accept": "Принять",
  "reject": "Отклонить",
  "delete_friend": "Удалить друга",
  "retry": "Повторить",
  "login_title": "Вход в KishkaBlox",
  "register_title": "Создать аккаунт KishkaBlox",
  "nick": "Никнейм",
  "nick_hint": "3-20 символов: буквы, цифры, подчёркивание",
  "password": "Пароль",
  "password_hint": "Минимум 6 символов, любой",
  "login_btn": "Войти",
  "register_btn": "Создать аккаунт",
  "to_register": "Нет аккаунта? Создать",
  "to_login": "Уже есть аккаунт? Войти",
  "err_bad_nick": "Никнейм должен быть от 3 до 20 символов: только буквы, цифры и подчёркивание",
  "err_bad_password": "Пароль должен содержать минимум 6 символов",
  "err_taken": "Этот никнейм уже занят. Выберите другой",
  "err_has_account": "У этого аккаунта Kishka уже есть аккаунт KishkaBlox",
  "err_not_found": "Аккаунта с таким никнеймом нет",
  "err_wrong_password": "Неправильный никнейм или пароль",
  "err_too_many": "Слишком много неудачных попыток. Попробуйте через несколько минут",
  "err_error": "Не удалось выполнить. Проверьте интернет и попробуйте ещё раз",
  "err_empty": "Введите никнейм и пароль",
  "join_not_logged_in": "Вы не вошли в аккаунт KishkaBlox.",
  "joining": "Присоединение к игре"
 },
 "en": {
  "tab": "KishkaBlox",
  "home": "Home",
  "more": "More",
  "logout": "Log out",
  "logout_title": "Are you sure?",
  "logout_text": "You will be logged out of your KishkaBlox account.",
  "yes": "Yes",
  "no": "No",
  "add_friends": "Add Friends",
  "add_friend": "Add friend",
  "request_sent": "Request sent",
  "accept_request": "Accept friend request?",
  "accept": "Accept",
  "reject": "Reject",
  "delete_friend": "Delete friend",
  "retry": "Retry",
  "login_title": "Log in to KishkaBlox",
  "register_title": "Create a KishkaBlox account",
  "nick": "Nickname",
  "nick_hint": "3-20 characters: letters, digits, underscore",
  "password": "Password",
  "password_hint": "At least 6 characters, anything goes",
  "login_btn": "Log in",
  "register_btn": "Create account",
  "to_register": "No account? Create one",
  "to_login": "Already have an account? Log in",
  "err_bad_nick": "The nickname must be 3-20 characters: only letters, digits and underscore",
  "err_bad_password": "The password must have at least 6 characters",
  "err_taken": "This nickname is already taken. Choose another one",
  "err_has_account": "This Kishka account already has a KishkaBlox account",
  "err_not_found": "There is no account with this nickname",
  "err_wrong_password": "Wrong nickname or password",
  "err_too_many": "Too many failed attempts. Try again in a few minutes",
  "err_error": "Could not do it. Check the internet and try again",
  "err_empty": "Enter a nickname and a password",
  "join_not_logged_in": "You are not logged in to your KishkaBlox account.",
  "joining": "Joining the game"
 }
};
    var SESSION_KEY = 'kishkablox.web.session';
    var CACHE_PREFIX = 'kishka.web.blox.';
    var PLAY_LOADING_MS = 3000;
    var REQUEST_TIMEOUT_MS = 20000;

    // Ігри вкладки. page — сторінка гри на сайті (папка blox/ збирається з blox_game/ репозиторію, див. web/build-site.js).
    // Лише на сайті: кнопка «Завантажити застосунок» (веде на download.html, а та САМА качає найновіший APK з розділу Releases)
    // Підпис сірої кнопки «Грати офлайн» (як у застосунку: коротша сіра кнопка праворуч від синьої)
    var OFF = { uk: 'Офлайн', ru: 'Офлайн', en: 'Offline' };
    var DL = { uk: 'Завантажити застосунок для Android', ru: 'Скачать приложение для Android', en: 'Download the Android app' };
    var GAMES = [
        { id: 'realistic_cars', title: 'Realistic cars', page: 'blox/game.html', icon: 'realisticCars' },
        { id: 'scp_laboratory', title: 'SCP: Laboratory', page: 'blox/scp.html', icon: 'scp' }
    ];

    var SVG = {
        home: '<svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>',
        more: '<svg viewBox="0 0 24 24"><path d="M6 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm12 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>',
        padd: '<svg viewBox="0 0 24 24"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>',
        back: '<svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20z"/></svg>',
        search: '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>',
        play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
        down: '<svg viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2z"/></svg>',
        exit: '<svg viewBox="0 0 24 24"><path d="M10.09 15.59 11.5 17l5-5-5-5-1.41 1.41L12.67 11H3v2h9.67zM19 3H5a2 2 0 0 0-2 2v4h2V5h14v14H5v-4H3v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z"/></svg>',
        wifioff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 9a15 15 0 0 1 20 0"/><path d="M5.5 12.5a10 10 0 0 1 13 0"/><path d="M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="19.5" r="1" fill="currentColor"/><path d="M4 3l16 18"/></svg>',
        eye: '<svg viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>',
        eyeoff: '<svg viewBox="0 0 24 24"><path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46A11.8 11.8 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78 3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/></svg>',
        clock: '<svg viewBox="0 0 24 24"><circle cx="9.5" cy="7.5" r="4.2"/><path d="M1 21a8.5 8.5 0 0 1 17 0z" transform="translate(0 -2.5)"/><circle cx="17.4" cy="17" r="6.3" fill="#fff"/><circle cx="17.4" cy="17" r="4.9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M17.4 17V14M17.4 17l2.3 1.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg>'
    };

    function build(host, ctx) {
        var el = ctx.el, txt = ctx.txt, clear = ctx.clear;
        var email = ctx.email;
        var dead = false;
        var st = { state: 'loading', nick: '', friends: [], incoming: [], outgoing: [] };
        var page = 0;            // 0 — Головна, 1 — Ще
        var addOpen = false;     // екран «Додати друзів»
        var gameOpen = null;     // відкрита сторінка гри (об'єкт із GAMES)
        var starting = 0;        // 0 — нічого; 1 — натиснули синю (онлайн), 2 — сіру (офлайн): відповідна кнопка показує круговий індикатор
        var pollTimer = null, seq = 0;
        var loginState = { register: null, nick: '', pass: '', show: false, error: '', busy: false };

        function B(key) { var l = ctx.lang(); return (S[l] && S[l][key]) || (S.en && S.en[key]) || key; }
        function icon(name) { var d = el('span', 'bxic'); d.innerHTML = SVG[name]; return d; }
        function imgUrl(key) { var u = (ctx.cfg.icons || {})[key]; return u || ''; }

        // ---------------------------------------------------------------- сервер
        function request(ev, payload, cb) {
            var finished = false;
            var t = setTimeout(function () { if (!finished) { finished = true; cb(null); } }, REQUEST_TIMEOUT_MS);
            payload = payload || {}; payload.email = email;
            ctx.emit(ev, payload, function (res) {
                if (finished) return; finished = true; clearTimeout(t); cb(res || null);
            });
        }
        function cacheKey() { return CACHE_PREFIX + email; }
        function applyStatus(res) {
            var s = res && res.state;
            if (s !== 'none' && s !== 'out' && s !== 'in') return false;
            st.nick = res.nick || '';
            st.friends = Array.isArray(res.friends) ? res.friends : [];
            st.incoming = Array.isArray(res.incoming) ? res.incoming : [];
            st.outgoing = Array.isArray(res.outgoing) ? res.outgoing : [];
            st.state = s; return true;
        }
        function refresh() {
            if (dead) return;
            var my = ++seq;
            request('blox_status', {}, function (res) {
                if (dead || my !== seq) return;
                if (res && res.success && applyStatus(res)) {
                    try { localStorage.setItem(cacheKey(), JSON.stringify(res)); } catch (e) { /* сховище недоступне */ }
                    softRender();
                } else if (st.state === 'loading') { st.state = 'error'; render(); }
            });
        }
        var lastSig = '';
        function sig() { return [st.state, st.nick, st.friends.join(','), st.incoming.join(','), st.outgoing.join(',')].join('|'); }
        // Екран перемальовуємо, лише коли змінились дані (щоб не збивати введення й прокрутку)
        function softRender() { var s = sig() + '|' + page + addOpen + (gameOpen ? gameOpen.id : '') + starting; if (s !== lastSig) render(); }

        // ---------------------------------------------------------------- екрани
        function render() {
            if (dead) return;
            lastSig = sig() + '|' + page + addOpen + (gameOpen ? gameOpen.id : '') + starting;
            clear(host);
            var pane = el('div', 'bx');
            host.appendChild(pane);
            if (st.state === 'loading') { var sp = el('div', 'bxcenter'); sp.appendChild(el('div', 'bxspin')); pane.appendChild(sp); return; }
            if (st.state === 'error') { pane.appendChild(errorScreen()); return; }
            if (st.state === 'none' || st.state === 'out') { pane.appendChild(loginScreen(st.state === 'out')); return; }
            pane.appendChild(homeScreen());
        }

        function errorScreen() {
            var w = el('div', 'bxcenter'), c = el('div', 'bxerr');
            c.appendChild(txt('div', 'bxerrtxt', B('err_error')));
            var b = txt('button', 'btn', B('retry')); b.style.marginTop = '16px';
            b.addEventListener('click', function () { st.state = 'loading'; render(); refresh(); });
            c.appendChild(b); w.appendChild(c); return w;
        }

        function errText(code) {
            var m = { bad_nick: 'err_bad_nick', bad_password: 'err_bad_password', taken: 'err_taken', has_account: 'err_has_account', not_found: 'err_not_found', wrong_password: 'err_wrong_password', too_many: 'err_too_many' };
            return B(m[code] || 'err_error');
        }
        function defaultNick() {
            var c = String(ctx.name || '').trim().replace(/ /g, '_').replace(/[^0-9A-Za-z_\u0400-\u04FF]/g, '').slice(0, 20);
            return c.length >= 3 ? c : '';
        }

        // Вхід / створення акаунта: біла картка, як екран входу в Kishka (і в застосунку, і на сайті)
        function loginScreen(accountExists) {
            if (loginState.register === null) { loginState.register = !accountExists; loginState.nick = accountExists ? st.nick : defaultNick(); }
            var wrap = el('div', 'bxlogin auth'), card = el('div', 'card');
            var im = el('img', 'logo'); im.src = imgUrl('kishkablox'); im.alt = ''; card.appendChild(im);
            card.appendChild(txt('h1', null, loginState.register ? B('register_title') : B('login_title')));
            var fNick = el('input', 'fld'); fNick.type = 'text'; fNick.placeholder = B('nick'); fNick.value = loginState.nick; fNick.autocomplete = 'username'; fNick.autocapitalize = 'off'; fNick.maxLength = 20;
            card.appendChild(fNick);
            if (loginState.register) card.appendChild(txt('div', 'hint', B('nick_hint')));
            var pw = el('div', 'pwrow'), fPass = el('input', 'fld'); fPass.type = loginState.show ? 'text' : 'password'; fPass.placeholder = B('password'); fPass.value = loginState.pass; fPass.autocomplete = loginState.register ? 'new-password' : 'current-password';
            var eye = el('button', 'eye'); eye.type = 'button'; eye.innerHTML = loginState.show ? SVG.eyeoff : SVG.eye;
            eye.addEventListener('click', function () { loginState.show = !loginState.show; fPass.type = loginState.show ? 'text' : 'password'; eye.innerHTML = loginState.show ? SVG.eyeoff : SVG.eye; });
            pw.appendChild(fPass); pw.appendChild(eye); card.appendChild(pw);
            if (loginState.register) card.appendChild(txt('div', 'hint', B('password_hint')));
            var msg = el('div', 'msgline'); msg.textContent = loginState.error; card.appendChild(msg);
            var go = txt('button', 'btn full', loginState.register ? B('register_btn') : B('login_btn')); go.disabled = loginState.busy; card.appendChild(go);
            var sw = txt('button', 'bxlink', loginState.register ? B('to_login') : B('to_register')); sw.type = 'button'; card.appendChild(sw);
            fNick.addEventListener('input', function () { fNick.value = fNick.value.replace(/ /g, ''); loginState.nick = fNick.value; loginState.error = ''; msg.textContent = ''; });
            fPass.addEventListener('input', function () { loginState.pass = fPass.value; loginState.error = ''; msg.textContent = ''; });
            function submit() {
                if (loginState.busy) return;
                var nick = loginState.nick.trim(), pass = loginState.pass;
                if (!nick || !pass) { msg.textContent = loginState.error = B('err_empty'); return; }
                if (loginState.register) {
                    if (nick.length < 3 || nick.length > 20 || !/^[0-9A-Za-z_\u0400-\u04FF]+$/.test(nick)) { msg.textContent = loginState.error = B('err_bad_nick'); return; }
                    if (pass.length < 6) { msg.textContent = loginState.error = B('err_bad_password'); return; }
                }
                loginState.busy = true; go.disabled = true; msg.textContent = '';
                request(loginState.register ? 'blox_register' : 'blox_login', { nick: nick, password: pass }, function (res) {
                    loginState.busy = false; go.disabled = false;
                    if (res && res.success) { loginState.pass = ''; loginState.error = ''; loginState.register = null; refresh(); return; }
                    msg.textContent = loginState.error = res ? errText(res.code) : B('err_error');
                });
            }
            go.addEventListener('click', submit);
            fPass.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
            fNick.addEventListener('keydown', function (e) { if (e.key === 'Enter') fPass.focus(); });
            sw.addEventListener('click', function () {
                loginState.register = !loginState.register; loginState.error = '';
                loginState.nick = loginState.register ? '' : (accountExists ? st.nick : loginState.nick); render();
            });
            wrap.appendChild(card); return wrap;
        }

        // Домашній екран: меню зліва (Головна, Ще), праворуч — вибрана сторінка
        function homeScreen() {
            if (addOpen) return addFriendsScreen();
            if (gameOpen) return gameDetail();
            var row = el('div', 'bxhome');
            var rail = el('div', 'bxrail');
            function item(idx, ic, label) {
                var b = el('button', 'bxitem' + (page === idx ? ' on' : '')); b.type = 'button';
                b.appendChild(icon(ic)); b.appendChild(txt('span', null, label));
                b.addEventListener('click', function () { page = idx; render(); });
                rail.appendChild(b);
            }
            item(0, 'home', B('home')); item(1, 'more', B('more'));
            row.appendChild(rail);
            var body = el('div', 'bxbody');
            body.appendChild(page === 0 ? homePage() : morePage());
            row.appendChild(body);
            return row;
        }

        function circle(cls, url) { var c = el('div', 'bxcircle ' + (cls || '')); if (url) { var i = el('img'); i.src = url; i.alt = ''; c.appendChild(i); } return c; }

        function homePage() {
            var col = el('div', 'bxcol');
            var head = el('div', 'bxhead');
            head.appendChild(circle('grey', ctx.avatarUrl || imgUrl('kishka')));
            head.appendChild(txt('div', 'bxnick', st.nick)); col.appendChild(head);
            st.incoming.forEach(function (nick) {
                var card = el('div', 'bxcard');
                card.appendChild(txt('div', 'bxcardnick', nick));
                card.appendChild(txt('div', 'bxcardsub', B('accept_request')));
                var acts = el('div', 'bxacts');
                var ok = txt('button', 'btn', B('accept')), no = txt('button', 'btn ghost', B('reject'));
                function respond(accept) { ok.disabled = no.disabled = true; request('blox_respond', { nick: nick, accept: accept }, function (res) { if (!(res && res.success)) { ok.disabled = no.disabled = false; ctx.notice(B('err_error')); } refresh(); }); }
                ok.addEventListener('click', function () { respond(true); }); no.addEventListener('click', function () { respond(false); });
                acts.appendChild(ok); acts.appendChild(no); card.appendChild(acts); col.appendChild(card);
            });
            var friends = el('div', 'bxfriends');
            var add = el('button', 'bxfriend'); add.type = 'button';
            var ac = el('div', 'bxcircle purple'); ac.appendChild(icon('padd')); add.appendChild(ac); add.appendChild(txt('span', 'bxfl2', B('add_friends')));
            add.addEventListener('click', function () { addOpen = true; render(); });
            friends.appendChild(add);
            st.friends.forEach(function (nick) {
                var f = el('button', 'bxfriend'); f.type = 'button'; f.appendChild(el('div', 'bxcircle grey')); f.appendChild(txt('span', 'bxfl1', nick));
                f.addEventListener('click', function () {
                    ctx.dialog(null, null, [{ label: B('delete_friend'), cls: 'red', fn: function () {
                        request('blox_delete_friend', { nick: nick }, function (res) { if (!(res && res.success)) ctx.notice(B('err_error')); refresh(); });
                    } }]);
                });
                friends.appendChild(f);
            });
            col.appendChild(friends);
            col.appendChild(el('div', 'bxline'));
            var tiles = el('div', 'bxtiles');
            GAMES.forEach(function (g) {
                var t = el('button', 'bxtile'); t.type = 'button';
                var im = el('img'); im.src = imgUrl(g.icon); im.alt = ''; t.appendChild(im);
                t.appendChild(txt('span', null, g.title));
                t.addEventListener('click', function () { gameOpen = g; starting = 0; render(); });
                tiles.appendChild(t);
            });
            col.appendChild(tiles);
            return col;
        }

        function morePage() {
            var col = el('div', 'bxcol');
            var b = el('button', 'bxlogout'); b.type = 'button'; b.appendChild(icon('exit')); b.appendChild(txt('span', null, B('logout')));
            b.addEventListener('click', function () {
                ctx.dialog(B('logout_title'), B('logout_text'), [{ label: B('no'), cls: 'ghost' }, { label: B('yes'), cls: 'red', fn: function () {
                    request('blox_logout', {}, function (res) { if (!(res && res.success)) ctx.notice(B('err_error')); page = 0; loginState.register = null; refresh(); });
                } }]);
            });
            if (ctx.cfg && ctx.cfg.apk) {
                var dl = el('a', 'bxlogout bxdl'); dl.href = ctx.cfg.apk; dl.target = '_blank'; dl.rel = 'noopener';
                dl.appendChild(icon('down')); dl.appendChild(txt('span', null, DL[ctx.lang()] || DL.en));
                dl.style.marginBottom = '12px'; col.appendChild(dl);
            }
            col.appendChild(b); return col;
        }

        // «Додати друзів»: стрілочка зліва зверху, поле пошуку з лупою, картка знайденого ніка
        function addFriendsScreen() {
            var wrap = el('div', 'bxadd'), top = el('div', 'bxaddtop');
            var back = el('button', 'bxback'); back.type = 'button'; back.appendChild(icon('back'));
            back.addEventListener('click', function () { addOpen = false; render(); });
            var fw = el('div', 'bxsearch'); fw.appendChild(icon('search'));
            var inp = el('input'); inp.type = 'text'; inp.placeholder = B('nick'); inp.autocapitalize = 'off'; inp.autocomplete = 'off'; fw.appendChild(inp);
            top.appendChild(back); top.appendChild(fw); wrap.appendChild(top);
            var out = el('div', 'bxresult'); wrap.appendChild(out);
            var timer = null, query = '', sending = false;
            function show(found) {
                clear(out); if (!found) return;
                var card = el('div', 'bxcard row'); card.appendChild(el('div', 'bxcircle grey small'));
                card.appendChild(txt('div', 'bxcardnick grow', found.nick));
                if (found.relation === 'sent') { var c = el('span', 'bxclock'); c.innerHTML = SVG.clock; card.appendChild(c); }
                else if (found.relation !== 'friend') {
                    var btn = txt('button', 'btn', B('add_friend')); btn.disabled = sending;
                    btn.addEventListener('click', function () {
                        if (sending) return; sending = true; btn.disabled = true;
                        request('blox_add_friend', { nick: found.nick }, function (res) {
                            sending = false;
                            if (res && res.success) show({ nick: found.nick, relation: res.relation || 'sent' }); else { btn.disabled = false; ctx.notice(B('err_error')); }
                        });
                    });
                    card.appendChild(btn);
                }
                out.appendChild(card);
            }
            function run(text) {
                request('blox_search', { query: text }, function (res) {
                    if (inp.value.trim() !== text) return;           // відповідь для застарілого запиту
                    if (res && res.success) show(res.found ? { nick: res.nick, relation: res.relation || 'none' } : null);
                });
            }
            inp.addEventListener('input', function () {
                inp.value = inp.value.replace(/ /g, ''); query = inp.value.trim(); clear(out); clearTimeout(timer);
                if (query) timer = setTimeout(function () { run(query); }, 350);
            });
            inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && query) { clearTimeout(timer); run(query); } });
            setTimeout(function () { try { inp.focus(); } catch (e) { /* ignore */ } }, 50);
            return wrap;
        }

        // Сторінка гри: стрілочка назад, квадратна картинка, назва, синя кнопка запуску
        function gameDetail() {
            var wrap = el('div', 'bxgame'), col = el('div', 'bxgamecol');
            var back = el('button', 'bxback'); back.type = 'button'; back.appendChild(icon('back'));
            back.addEventListener('click', function () { if (starting) return; gameOpen = null; render(); });
            col.appendChild(back);
            var row = el('div', 'bxgamerow'), im = el('img'); im.src = imgUrl(gameOpen.icon); im.alt = ''; row.appendChild(im);
            var info = el('div', 'bxgameinfo'); info.appendChild(txt('div', 'bxgametitle', gameOpen.title));
            var btns = el('div', 'bxbtns');
            var play = el('button', 'bxplay'); play.type = 'button'; play.disabled = starting !== 0;
            if (starting === 1) play.appendChild(el('div', 'bxspin white')); else play.appendChild(icon('play'));
            play.addEventListener('click', function () { startGame(gameOpen, false); });
            // Другий режим: коротша сіра кнопка праворуч від синьої — гра без сервера (на цьому пристрої)
            var off = el('button', 'bxoff'); off.type = 'button'; off.disabled = starting !== 0;
            if (starting === 2) off.appendChild(el('div', 'bxspin dark'));
            else { off.appendChild(icon('wifioff')); off.appendChild(txt('span', null, OFF[ctx.lang()] || OFF.en)); }
            off.addEventListener('click', function () { startGame(gameOpen, true); });
            btns.appendChild(play); btns.appendChild(off); info.appendChild(btns); row.appendChild(info); col.appendChild(row); wrap.appendChild(col); return wrap;
        }

        // Після кнопки — 3 с круговий індикатор (як у застосунку), у цей час отримуємо токен для сторінки гри; далі відкривається гра
        function startGame(game, offline) {
            if (starting) return; starting = offline ? 2 : 1; render();
            var minDone = false, res;
            if (offline) {
                // Офлайн: токен і сервер не потрібні; сторінка гри відкривається з ?offline=1 і запускає локальний світ
                try { sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: '', nick: st.nick || 'Player', email: email })); } catch (e) { /* ignore */ }
                setTimeout(function () { if (!dead) window.location.href = game.page + '?offline=1'; }, PLAY_LOADING_MS);
                return;
            }
            function go() {
                if (dead || !minDone || res === undefined) return;
                if (res && res.success && res.token) {
                    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: res.token, nick: res.nick, email: res.email })); } catch (e) { /* ignore */ }
                    window.location.href = game.page; return;
                }
                starting = 0; render(); ctx.notice(res && res.code === 'not_logged_in' ? B('join_not_logged_in') : B('err_error'));
            }
            setTimeout(function () { minDone = true; go(); }, PLAY_LOADING_MS);
            request('blox_web_token', {}, function (r) { res = r || { success: false }; go(); });
        }

        // ---------------------------------------------------------------- запуск
        try {
            var cached = localStorage.getItem(cacheKey());
            if (cached) applyStatus(JSON.parse(cached));
        } catch (e) { /* кеш пошкоджено — чекаємо сервер */ }
        render(); refresh();
        pollTimer = setInterval(function () { if (st.state === 'in') refresh(); }, 15000);
        return {
            refresh: refresh,
            destroy: function () { dead = true; clearInterval(pollTimer); }
        };
    }

    window.KishkaBloxTab = { build: build, games: GAMES, strings: S };
})();
