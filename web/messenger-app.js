// Kishka Messenger — веб-версія. Той самий сервер і той самий протокол Socket.IO, що й у застосунку Android; вигляд теж як у застосунку
// (кольори ViberPurple, картки контактів, бульбашки з градієнтом, нижня панель із шістьма вкладками):
// вхід (Firebase, лише реєстрація й вхід), контакти, чати, файли, видалення для всіх, «пише…», галочки, «в мережі / 3 хв / 16:56»,
// ГОЛОСОВІ ДЗВІНКИ (той самий кодек IMA ADPCM і той самий сигнальний протокол, що й у застосунку; історія дзвінків),
// Gemini і ChatGPT (історія, вибір моделі, зупинка), @gemini / @chatgpt у чаті, профіль, ID і посилання, KishkaBlox, мови uk/ru/en.
// Без емодзі: тільки SVG-значки. Повідомлення на сервері, у браузері лишається лише кеш останніх повідомлень.
// НЕ входить: відеодзвінки й демонстрація екрана (потребують відеоканалу застосунку), push-сповіщення, коли вкладку закрито.
(function () {
    'use strict';
    var WEB_BUILD = '__BUILD__';          // підставляється під час збирання сайту (web/build-site.js); показується в «Акаунті»
    var CFG = window.KISHKA_MSG || {};
    var SERVER = String(CFG.server || 'https://kishka.onrender.com').replace(/\/+$/, '');
    var SERVER_LIST = [SERVER], serverReady = false;     // список і вибір сервера (основний / запасний): web/server-pool.js, servers.json
    var ICONS = CFG.icons || {};
    var root = document.getElementById('root');

    // ------------------------------------------------------------------ тексти
    var TX = {
        uk: { app: 'Kishka Messenger', login: 'Вхід', register: 'Реєстрація', name: 'Ім\u2019я', email: 'Пошта', pass: 'Пароль', enter: 'Увійти', create: 'Створити акаунт',
            sub: 'Месенджер Kishka', chats: 'Чати', contacts: 'Контакти', account: 'Акаунт', addContact: 'Додати контакт', addBy: 'Пошта або ID користувача', add: 'Додати',
            noContacts: 'Контактів ще немає. Додайте першого — за поштою або ID.', noMsgs: 'Повідомлень ще немає', typeMsg: 'Повідомлення', typing: 'пише\u2026',
            online: 'в мережі', min: 'хв', send: 'Надіслати', attach: 'Прикріпити файл', del: 'Видалити для всіх', copy: 'Копіювати', delContact: 'Видалити контакт',
            confirmDel: 'Видалити це повідомлення для всіх?', confirmDelContact: 'Видалити контакт?', yes: 'Так', no: 'Ні', ok: 'OK', cancel: 'Скасувати', close: 'Закрити',
            logout: 'Вийти', save: 'Зберегти', changePhoto: 'Змінити фото', yourId: 'Ваш ID', yourLink: 'Ваше посилання', copyLink: 'Копіювати', copied: 'Скопійовано', share: 'Поділитися',
            notFound: 'Такого користувача не знайдено', notReg: 'Користувача немає в Kishka', already: 'Уже в контактах', cantSelf: 'Це ви', netErr: 'Немає зв\u2019язку з сервером. Спробуйте ще раз',
            connecting: 'З\u2019єднання\u2026', waking: 'Сервер прокидається, це може тривати до хвилини\u2026', file: 'Файл', uploadFail: 'Не вдалося завантажити файл',
            gemini: 'Gemini', chatgpt: 'ChatGPT', blox: 'KishkaBlox', thinking: 'думає', sec: 'с', stop: 'Зупинити', clearMem: 'Очистити пам\u2019ять', askAi: 'Напишіть запитання',
            bloxText: 'KishkaBlox — гра Realistic cars у браузері. Акаунт KishkaBlox створюється в застосунку Kishka.', openBlox: 'Відкрити KishkaBlox', callsApp: 'Голосові дзвінки працюють у браузері. Відео й демонстрація екрана доступні в застосунку Kishka для Android.',
            getApp: 'Завантажити застосунок', userCard: 'Користувач Kishka', write: 'Написати', addToContacts: 'Додати в контакти', yourProfile: 'Це ваш профіль', language: 'Мова',
            calls: 'Дзвінки', callHistory: 'Історія дзвінків', callsEmpty: 'Історія дзвінків порожня', clear: 'Очистити', clearConfirm: 'Очистити історію дзвінків?', del2: 'Видалити', all: 'Усі', unread: 'Непрочитані', unreadEmpty: 'Непрочитаних чатів немає',
            callBtn: 'Подзвонити', calling: 'Дзвінок\u2026', incomingCall: 'Вхідний дзвінок', accept: 'Відповісти', decline: 'Відхилити', endCall: 'Завершити', mute: 'Вимкнути мікрофон', unmute: 'Увімкнути мікрофон',
            micDenied: 'Дозвольте доступ до мікрофона, щоб дзвонити', callBusy: 'Лінія зайнята', callOffline: 'Абонент не в мережі', callDeclinedByPeer: 'Абонент відхилив дзвінок', callEnded: 'Дзвінок завершено',
            stEnded: 'Розмова', stMissed: 'Пропущений', stDeclined: 'Відхилений', stCancelled: 'Скасований', stUnavailable: 'Не в мережі', stBusy: 'Зайнято', stNoAnswer: 'Без відповіді', dirOut: 'Вихідний', dirIn: 'Вхідний',
            accountSettings: 'Налаштування акаунта', choosePhoto: 'Вибрати фото', yourName: 'Ім\u2019я', saveChanges: 'Зберегти зміни', invite: 'Запросити', download: 'Завантажити',
            googleBtn: 'Продовжити з Google', orWord: 'або', e_googleoff: 'Вхід через Google не ввімкнено у Firebase: Authentication -> Sign-in method -> Google -> Enable', e_popup: 'Браузер заблокував вікно входу Google. Дозвольте спливаючі вікна для цього сайту й спробуйте ще раз',
            e_empty: 'Заповніть усі поля', e_cred: 'Невірна пошта або пароль', e_exists: 'Ця пошта вже зареєстрована', e_weak: 'Пароль занадто простий (мінімум 6 символів)', e_mail: 'Невірна пошта',
            e_net: 'Немає інтернету', e_many: 'Забагато спроб. Зачекайте', e_cfg: 'Вхід не налаштовано: перевірте Firebase у messenger-config.js', e_key: 'Firebase відхилив ключ API. Зареєструйте веб-застосунок у Firebase (див. інструкцію)', e_domain: 'Домен цього сайту не дозволено у Firebase: додайте його в Authentication -> Settings -> Authorized domains',
            banned: 'Ваш акаунт було забанено', aiOff: 'Доступ до цього ШІ вимкнено', empty: 'Порожньо', today: 'Сьогодні', yesterday: 'Вчора', delMsgFail: 'Видаляти можна лише свої повідомлення' },
        ru: { app: 'Kishka Messenger', login: 'Вход', register: 'Регистрация', name: 'Имя', email: 'Почта', pass: 'Пароль', enter: 'Войти', create: 'Создать аккаунт',
            sub: 'Мессенджер Kishka', chats: 'Чаты', contacts: 'Контакты', account: 'Аккаунт', addContact: 'Добавить контакт', addBy: 'Почта или ID пользователя', add: 'Добавить',
            noContacts: 'Контактов пока нет. Добавьте первого — по почте или ID.', noMsgs: 'Сообщений пока нет', typeMsg: 'Сообщение', typing: 'пишет\u2026',
            online: 'в сети', min: 'мин', send: 'Отправить', attach: 'Прикрепить файл', del: 'Удалить для всех', copy: 'Копировать', delContact: 'Удалить контакт',
            confirmDel: 'Удалить это сообщение для всех?', confirmDelContact: 'Удалить контакт?', yes: 'Да', no: 'Нет', ok: 'OK', cancel: 'Отмена', close: 'Закрыть',
            logout: 'Выйти', save: 'Сохранить', changePhoto: 'Сменить фото', yourId: 'Ваш ID', yourLink: 'Ваша ссылка', copyLink: 'Копировать', copied: 'Скопировано', share: 'Поделиться',
            notFound: 'Такого пользователя не найдено', notReg: 'Пользователя нет в Kishka', already: 'Уже в контактах', cantSelf: 'Это вы', netErr: 'Нет связи с сервером. Попробуйте ещё раз',
            connecting: 'Соединение\u2026', waking: 'Сервер просыпается, это может занять до минуты\u2026', file: 'Файл', uploadFail: 'Не удалось загрузить файл',
            gemini: 'Gemini', chatgpt: 'ChatGPT', blox: 'KishkaBlox', thinking: 'думает', sec: 'с', stop: 'Остановить', clearMem: 'Очистить память', askAi: 'Напишите вопрос',
            bloxText: 'KishkaBlox — игра Realistic cars в браузере. Аккаунт KishkaBlox создаётся в приложении Kishka.', openBlox: 'Открыть KishkaBlox', callsApp: 'Голосовые звонки работают в браузере. Видео и демонстрация экрана доступны в приложении Kishka для Android.',
            getApp: 'Скачать приложение', userCard: 'Пользователь Kishka', write: 'Написать', addToContacts: 'Добавить в контакты', yourProfile: 'Это ваш профиль', language: 'Язык',
            calls: 'Звонки', callHistory: 'История звонков', callsEmpty: 'История звонков пуста', clear: 'Очистить', clearConfirm: 'Очистить историю звонков?', del2: 'Удалить', all: 'Все', unread: 'Непрочитанные', unreadEmpty: 'Непрочитанных чатов нет',
            callBtn: 'Позвонить', calling: 'Звонок\u2026', incomingCall: 'Входящий звонок', accept: 'Ответить', decline: 'Отклонить', endCall: 'Завершить', mute: 'Выключить микрофон', unmute: 'Включить микрофон',
            micDenied: 'Разрешите доступ к микрофону, чтобы звонить', callBusy: 'Линия занята', callOffline: 'Абонент не в сети', callDeclinedByPeer: 'Абонент отклонил звонок', callEnded: 'Звонок завершён',
            stEnded: 'Разговор', stMissed: 'Пропущенный', stDeclined: 'Отклонён', stCancelled: 'Отменён', stUnavailable: 'Не в сети', stBusy: 'Занято', stNoAnswer: 'Без ответа', dirOut: 'Исходящий', dirIn: 'Входящий',
            accountSettings: 'Настройки аккаунта', choosePhoto: 'Выбрать фото', yourName: 'Имя', saveChanges: 'Сохранить изменения', invite: 'Пригласить', download: 'Скачать',
            googleBtn: 'Продолжить с Google', orWord: 'или', e_googleoff: 'Вход через Google не включён в Firebase: Authentication -> Sign-in method -> Google -> Enable', e_popup: 'Браузер заблокировал окно входа Google. Разрешите всплывающие окна для этого сайта и попробуйте ещё раз',
            e_empty: 'Заполните все поля', e_cred: 'Неверная почта или пароль', e_exists: 'Эта почта уже зарегистрирована', e_weak: 'Пароль слишком простой (минимум 6 символов)', e_mail: 'Неверная почта',
            e_net: 'Нет интернета', e_many: 'Слишком много попыток. Подождите', e_cfg: 'Вход не настроен: проверьте Firebase в messenger-config.js', e_key: 'Firebase отклонил ключ API. Зарегистрируйте веб-приложение в Firebase (см. инструкцию)', e_domain: 'Домен этого сайта не разрешён в Firebase: добавьте его в Authentication -> Settings -> Authorized domains',
            banned: 'Ваш аккаунт был забанен', aiOff: 'Доступ к этому ИИ отключён', empty: 'Пусто', today: 'Сегодня', yesterday: 'Вчера', delMsgFail: 'Удалять можно только свои сообщения' },
        en: { app: 'Kishka Messenger', login: 'Sign in', register: 'Register', name: 'Name', email: 'Email', pass: 'Password', enter: 'Sign in', create: 'Create account',
            sub: 'Kishka messenger', chats: 'Chats', contacts: 'Contacts', account: 'Account', addContact: 'Add contact', addBy: 'Email or user ID', add: 'Add',
            noContacts: 'No contacts yet. Add the first one by email or ID.', noMsgs: 'No messages yet', typeMsg: 'Message', typing: 'typing\u2026',
            online: 'online', min: 'min', send: 'Send', attach: 'Attach a file', del: 'Delete for everyone', copy: 'Copy', delContact: 'Delete contact',
            confirmDel: 'Delete this message for everyone?', confirmDelContact: 'Delete this contact?', yes: 'Yes', no: 'No', ok: 'OK', cancel: 'Cancel', close: 'Close',
            logout: 'Sign out', save: 'Save', changePhoto: 'Change photo', yourId: 'Your ID', yourLink: 'Your link', copyLink: 'Copy', copied: 'Copied', share: 'Share',
            notFound: 'User not found', notReg: 'This user is not registered in Kishka', already: 'Already in your contacts', cantSelf: 'That is you', netErr: 'No connection to the server. Try again',
            connecting: 'Connecting\u2026', waking: 'The server is waking up, this can take up to a minute\u2026', file: 'File', uploadFail: 'Could not upload the file',
            gemini: 'Gemini', chatgpt: 'ChatGPT', blox: 'KishkaBlox', thinking: 'thinking', sec: 's', stop: 'Stop', clearMem: 'Clear memory', askAi: 'Type your question',
            bloxText: 'KishkaBlox is the Realistic cars game in your browser. The KishkaBlox account is created in the Kishka app.', openBlox: 'Open KishkaBlox', callsApp: 'Voice calls work in the browser. Video and screen sharing are available in the Kishka app for Android.',
            getApp: 'Download the app', userCard: 'Kishka user', write: 'Message', addToContacts: 'Add to contacts', yourProfile: 'This is your profile', language: 'Language',
            calls: 'Calls', callHistory: 'Call history', callsEmpty: 'Call history is empty', clear: 'Clear', clearConfirm: 'Clear the call history?', del2: 'Delete', all: 'All', unread: 'Unread', unreadEmpty: 'No unread chats',
            callBtn: 'Call', calling: 'Calling\u2026', incomingCall: 'Incoming call', accept: 'Answer', decline: 'Decline', endCall: 'End call', mute: 'Mute microphone', unmute: 'Unmute microphone',
            micDenied: 'Allow microphone access to make calls', callBusy: 'The line is busy', callOffline: 'The user is offline', callDeclinedByPeer: 'The call was declined', callEnded: 'Call ended',
            stEnded: 'Talked', stMissed: 'Missed', stDeclined: 'Declined', stCancelled: 'Cancelled', stUnavailable: 'Offline', stBusy: 'Busy', stNoAnswer: 'No answer', dirOut: 'Outgoing', dirIn: 'Incoming',
            accountSettings: 'Account settings', choosePhoto: 'Choose photo', yourName: 'Name', saveChanges: 'Save changes', invite: 'Invite', download: 'Download',
            googleBtn: 'Continue with Google', orWord: 'or', e_googleoff: 'Google sign-in is not enabled in Firebase: Authentication -> Sign-in method -> Google -> Enable', e_popup: 'The browser blocked the Google sign-in window. Allow pop-ups for this site and try again',
            e_empty: 'Fill in all fields', e_cred: 'Wrong email or password', e_exists: 'This email is already registered', e_weak: 'Password is too weak (6 characters minimum)', e_mail: 'Invalid email',
            e_net: 'No internet connection', e_many: 'Too many attempts. Please wait', e_cfg: 'Sign-in is not configured: check Firebase in messenger-config.js', e_key: 'Firebase rejected the API key. Register a web app in Firebase (see the guide)', e_domain: 'This site domain is not allowed in Firebase: add it in Authentication -> Settings -> Authorized domains',
            banned: 'Your account has been banned', aiOff: 'Access to this AI is turned off', empty: 'Empty', today: 'Today', yesterday: 'Yesterday', delMsgFail: 'You can delete only your own messages' }
    };
    var LANG_KEY = 'kishka.web.lang';
    function pickLang() {
        var s = null; try { s = localStorage.getItem(LANG_KEY); } catch (e) { /* ignore */ }
        if (s === 'uk' || s === 'ru' || s === 'en') return s;
        var n = String(navigator.language || 'en').toLowerCase();
        return n.indexOf('uk') === 0 ? 'uk' : (n.indexOf('ru') === 0 ? 'ru' : 'en');
    }
    var lang = pickLang();
    function T(k) { return (TX[lang] && TX[lang][k]) || TX.en[k] || k; }

    // ------------------------------------------------------------------ значки (SVG, без емодзі)
    var IC = {
        back: '<svg viewBox="0 0 24 24"><path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z"/></svg>',
        chat: '<svg viewBox="0 0 24 24"><path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z"/></svg>',
        people: '<svg viewBox="0 0 24 24"><path d="M16 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm-8 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0c-.3 0-.6 0-1 .1 1.2.8 2 2 2 3.400V19h6v-2.5c0-2.300-4.700-3.500-7-3.500z"/></svg>',
        user: '<svg viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5zm0 2c-3.300 0-10 1.700-10 5v3h20v-3c0-3.300-6.700-5-10-5z"/></svg>',
        send: '<svg viewBox="0 0 24 24"><path d="M2 21l21-9L2 3v7l15 2-15 2z"/></svg>',
        clip: '<svg viewBox="0 0 24 24"><path d="M16.500 6v11.500a4 4 0 0 1-8 0V5a2.500 2.500 0 0 1 5 0v10.500a1 1 0 0 1-2 0V6H10v9.500a2.500 2.500 0 0 0 5 0V5a4 4 0 0 0-8 0v12.500a5.500 5.500 0 0 0 11 0V6z"/></svg>',
        plus: '<svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z"/></svg>',
        trash: '<svg viewBox="0 0 24 24"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zM19 4h-3.500l-1-1h-5l-1 1H5v2h14z"/></svg>',
        copy: '<svg viewBox="0 0 24 24"><path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11z"/></svg>',
        tick: '<svg viewBox="0 0 24 24"><path d="M9 16.200 4.800 12l-1.400 1.400L9 19 21 7l-1.400-1.400z"/></svg>',
        ticks: '<svg viewBox="0 0 24 24"><path d="M1.500 13.500 6 18l1.400-1.400L2.900 12zM22.300 5.600 11.300 16.600 8.500 13.800 7.100 15.200l4.200 4.200 12.400-12.400zM17.800 5.600 16.400 7 11.300 12.100 12.700 13.500z"/></svg>',
        file: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm-1 7V3.500L18.500 9z"/></svg>',
        share: '<svg viewBox="0 0 24 24"><path d="M18 16.100a3 3 0 0 0-2 .8l-7-4.100a3.400 3.400 0 0 0 .1-.8 3.400 3.400 0 0 0-.1-.8l7-4.100A3 3 0 1 0 15 5a3.400 3.400 0 0 0 .1.800l-7 4.100a3 3 0 1 0 0 4.200l7.100 4.100a2.800 2.800 0 0 0-.1.700 2.900 2.900 0 1 0 2.900-2.900z"/></svg>',
        out: '<svg viewBox="0 0 24 24"><path d="M17 7l-1.400 1.400L18.200 11H8v2h10.200l-2.600 2.600L17 17l5-5zM4 5h8V3H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8v-2H4z"/></svg>',
        dots: '<svg viewBox="0 0 24 24"><path d="M12 8a2 2 0 1 0-2-2 2 2 0 0 0 2 2zm0 2a2 2 0 1 0 2 2 2 2 0 0 0-2-2zm0 6a2 2 0 1 0 2 2 2 2 0 0 0-2-2z"/></svg>',
        google: '<svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
        call: '<svg viewBox="0 0 24 24"><path d="M6.620 10.790c1.440 2.830 3.760 5.140 6.590 6.590l2.200-2.200c.270-.270.670-.360 1.020-.240 1.120.370 2.330.570 3.570.570.550 0 1 .450 1 1V20c0 .550-.450 1-1 1-9.390 0-17-7.610-17-17 0-.550.450-1 1-1h3.500c.550 0 1 .450 1 1 0 1.250.200 2.450.570 3.570.110.350.030.740-.250 1.020z"/></svg>',
        made: '<svg viewBox="0 0 24 24"><path d="M9 5v2h6.590L4 18.590 5.410 20 17 8.410V15h2V5z"/></svg>',
        received: '<svg viewBox="0 0 24 24"><path d="M20 5.410 18.590 4 7 15.590V9H5v10h10v-2H8.410z"/></svg>',
        missed: '<svg viewBox="0 0 24 24"><path d="M19.590 7 12 14.590 6.410 9H11V7H3v8h2v-4.590l7 7 9-9z"/></svg>',
        mic: '<svg viewBox="0 0 24 24"><path d="M12 14c1.660 0 2.990-1.340 2.990-3L15 5c0-1.660-1.340-3-3-3S9 3.340 9 5v6c0 1.660 1.340 3 3 3zm5.300-3c0 3-2.540 5.100-5.300 5.100S6.700 14 6.700 11H5c0 3.410 2.720 6.230 6 6.720V21h2v-3.280c3.280-.480 6-3.300 6-6.720z"/></svg>',
        micoff: '<svg viewBox="0 0 24 24"><path d="M19 11h-1.700c0 .740-.160 1.430-.430 2.050l1.230 1.230c.560-.980.900-2.090.900-3.280zm-4.020-.170c0-.060.020-.110.020-.170V5c0-1.660-1.340-3-3-3S9 3.340 9 5v.180l5.980 5.990zM4.270 3 3 4.270l6.010 6.010V11c0 1.660 1.330 3 2.990 3 .220 0 .440-.030.650-.080l1.660 1.660c-.710.330-1.500.520-2.310.520-2.760 0-5.300-2.100-5.300-5.100H5c0 3.410 2.720 6.230 6 6.720V21h2v-3.280c.910-.130 1.770-.450 2.540-.900L19.730 21 21 19.730z"/></svg>',
        padd: '<svg viewBox="0 0 24 24"><path d="M15 12c2.210 0 4-1.790 4-4s-1.790-4-4-4-4 1.790-4 4 1.790 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2zm9 4c-2.670 0-8 1.340-8 4v2h16v-2c0-2.660-5.330-4-8-4z"/></svg>',
        eye: '<svg viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>',
        eyeoff: '<svg viewBox="0 0 24 24"><path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46A11.8 11.8 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78 3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/></svg>',
        down: '<svg viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2z"/></svg>',
        broom: '<svg viewBox="0 0 24 24"><path d="M19.400 4.600 15.700 8.300 14 6.600 17.700 2.900 16.300 1.500 12.600 5.200 11 3.500 8 6.500l1.500 1.500L3 14.500V21h6.500l6.500-6.500 1.500 1.500 3-3-1.700-1.700 3.700-3.700z"/></svg>'
    };

    // ------------------------------------------------------------------ дрібні утиліти
    function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
    function txt(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; }
    function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
    function now() { return Date.now(); }
    function two(n) { return n < 10 ? '0' + n : '' + n; }
    function hhmm(ts) { var d = new Date(ts); return two(d.getHours()) + ':' + two(d.getMinutes()); }
    function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
    function dayLabel(ts) {
        var t = new Date(), k = dayKey(ts);
        if (k === dayKey(now())) return T('today');
        var y = new Date(t.getTime() - 86400000); if (k === dayKey(y.getTime())) return T('yesterday');
        var d = new Date(ts); return two(d.getDate()) + '.' + two(d.getMonth() + 1) + '.' + d.getFullYear();
    }
    function cleanEmail(e) { return String(e || '').trim().toLowerCase(); }
    function chatIdFor(a, b) {
        var e1 = cleanEmail(a).split('.').join('_dot_'), e2 = cleanEmail(b).split('.').join('_dot_');
        return e1 < e2 ? e1 + '_' + e2 : e2 + '_' + e1;
    }
    function absUrl(u) {
        if (!u) return '';
        if (!/^https?:/i.test(u)) return SERVER + u;
        for (var i = 0; i < SERVER_LIST.length; i++) if (SERVER_LIST[i] !== SERVER && u.indexOf(SERVER_LIST[i] + '/') === 0) return SERVER + u.slice(SERVER_LIST[i].length);   // посилання на мертвий сервер -> на активний
        return u;
    }
    function avatarOf(u) { return (u && u.avatarUrl) ? absUrl(u.avatarUrl) : ICONS.kishka; }
    function uid8() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
    function dbg() { if (CFG.debug && window.console) console.log.apply(console, arguments); }

    var toastTimer = null, toastBox = null;
    function toast(text) {
        if (!toastBox) { toastBox = el('div', 'toasts'); document.body.appendChild(toastBox); }
        clear(toastBox); toastBox.appendChild(txt('div', 'tinfo', text));
        clearTimeout(toastTimer); toastTimer = setTimeout(function () { clear(toastBox); }, 2600);
    }
    // Діалог із кнопками (замість білих смужок): confirm — Так/Ні, notice — OK
    function dialog(title, body, buttons) {
        var ov = el('div', 'ovl'), d = el('div', 'dlg');
        if (title) d.appendChild(txt('h3', null, title));
        if (body) { if (typeof body === 'string') d.appendChild(txt('p', null, body)); else d.appendChild(body); }
        var acts = el('div', 'acts');
        buttons.forEach(function (b) {
            var bt = txt('button', 'btn ' + (b.cls === undefined ? 'text' : b.cls), b.label);
            bt.addEventListener('click', function () { if (ov.parentNode) ov.parentNode.removeChild(ov); if (b.fn) b.fn(); });
            acts.appendChild(bt);
        });
        d.appendChild(acts); ov.appendChild(d);
        ov.addEventListener('click', function (e) { if (e.target === ov) ov.parentNode.removeChild(ov); });
        document.body.appendChild(ov); return ov;
    }
    function confirmDlg(text, onYes, danger) { dialog(null, text, [{ label: T('no'), cls: 'text' }, { label: T('yes'), cls: danger ? 'red' : '', fn: onYes }]); }
    function notice(text) { dialog(null, text, [{ label: T('ok'), cls: '' }]); }

    // ------------------------------------------------------------------ стан
    var me = null;                  // { email, name, avatarUrl, uid }
    var socket = null, online = false;
    var contacts = [];              // [{ email, name, avatarUrl }]
    var presence = {};              // email -> { online, lastSeen }
    var typingMap = {};             // email -> timeout id
    var msgs = {};                  // chatId -> [message]
    var deletedIds = {};            // chatId -> { id: true }
    var unread = {};                // chatId -> число
    var lastSeenFromMe = {};        // id -> true (повідомлення, які співрозмовник прочитав)
    var tab = 'chats';              // chats | gemini | chatgpt | blox | account
    var openPeer = null;            // email відкритого чату
    var ui = {};
    var callLog = [];               // журнал дзвінків (зберігається в браузері, як на пристрої в застосунку)
    var firebaseApp = null, auth = null;

    var CACHE_PREFIX = 'kishka.web.cache.';
    function cacheLoad() {
        if (!me) return;
        try { var d = JSON.parse(localStorage.getItem(CACHE_PREFIX + me.email) || 'null'); if (d) { msgs = d.msgs || {}; contacts = d.contacts || []; } } catch (e) { /* ignore */ }
    }
    var cacheTimer = null;
    function cacheSave() {
        if (!me) return; clearTimeout(cacheTimer);
        cacheTimer = setTimeout(function () {
            try {
                var slim = {}; Object.keys(msgs).forEach(function (k) { slim[k] = msgs[k].slice(-120); });
                localStorage.setItem(CACHE_PREFIX + me.email, JSON.stringify({ msgs: slim, contacts: contacts }));
            } catch (e) { /* ignore: сховище переповнене */ }
        }, 600);
    }

    // ------------------------------------------------------------------ сервер (Socket.IO)
    function emit(ev, data, cb) {
        if (typeof data === 'function') { cb = data; data = undefined; }
        if (socket && socket.connected) {
            if (data === undefined) { if (cb) socket.emit(ev, cb); else socket.emit(ev); }
            else if (cb) socket.emit(ev, data, cb); else socket.emit(ev, data);
            return true;
        }
        if (cb) cb(null);
        return false;
    }

    function connectSocket(afterConnect) {
        if (typeof window.io !== 'function') { notice(T('netErr')); return; }
        // Спершу обираємо сервер: основний (до 5 хвилин на «прокидання»), а якщо не відповів — запасний зі servers.json
        if (!serverReady && window.KishkaServers) {
            setStatus(T('connecting'));
            window.KishkaServers.resolve({ file: 'servers.json', fallback: [SERVER], onWait: function () { setStatus(T('waking')); } }).then(function (r) {
                SERVER = r.base; SERVER_LIST = r.list; serverReady = true; connectSocket(afterConnect);
            });
            return;
        }
        if (socket) { try { socket.off(); socket.disconnect(); } catch (e) { /* ignore */ } }
        var wake = setTimeout(function () { if (!online && ui.status) setStatus(T('waking')); }, 3500);
        socket = window.io(SERVER, { transports: ['websocket', 'polling'], reconnection: true, reconnectionDelay: 800, reconnectionDelayMax: 4000, timeout: 25000 });
        socket.on('blox_update', function () { if (ui.bloxTab) ui.bloxTab.refresh(); });
        socket.on('connect', function () {
            online = true; clearTimeout(wake); setStatus('');
            if (ui.bloxTab) ui.bloxTab.refresh();
            socket.emit('identify', { email: me.email });
            socket.emit('register_or_update_user', { email: me.email, name: me.name, avatarUrl: me.avatarUrl || undefined });
            socket.emit('presence_state', { email: me.email, active: !document.hidden });
            if (openPeer) socket.emit('join_chat', { chatId: chatIdFor(me.email, openPeer) });
            if (afterConnect) { var f = afterConnect; afterConnect = null; f(); }
            else { loadContacts(); loadPresence(); }
        });
        socket.on('disconnect', function () { online = false; setStatus(T('connecting')); });
        socket.on('connect_error', function () { if (!online) setStatus(T('waking')); });
        socket.on('account_banned', function () { notice(T('banned')); doLogout(true); });
        socket.on('contact_updated', function () { loadContacts(); });
        socket.on('presence_changed', function (p) { if (p && p.email) { presence[cleanEmail(p.email)] = { online: !!p.online, lastSeen: Number(p.lastSeen) || now() }; refreshLists(); } });
        socket.on('user_typing', function (p) {
            if (!p || !p.from) return; var f = cleanEmail(p.from); clearTimeout(typingMap[f]); delete typingMap[f];
            if (p.isTyping) typingMap[f] = setTimeout(function () { delete typingMap[f]; refreshLists(); }, 5000);
            refreshLists();
        });
        socket.on('load_history', function (rows) {
            if (!openPeer || !rows) return; var cid = chatIdFor(me.email, openPeer);
            var byId = {}; (msgs[cid] || []).forEach(function (m) { byId[m.id] = m; });
            rows.forEach(function (r) { var m = normMsg(r); if (!isDeleted(cid, m.id)) byId[m.id] = Object.assign(byId[m.id] || {}, m); });
            msgs[cid] = sortMsgs(byId); cacheSave(); renderMessages(true); markSeen();
        });
        socket.on('load_deleted', function (p) {
            if (!p || !p.chatId) return; deletedIds[p.chatId] = deletedIds[p.chatId] || {};
            (p.ids || []).forEach(function (id) { deletedIds[p.chatId][id] = true; });
            msgs[p.chatId] = (msgs[p.chatId] || []).filter(function (m) { return !deletedIds[p.chatId][m.id]; }); renderMessages(false);
        });
        socket.on('receive_message', function (r) { onReceive(normMsg(r)); });
        socket.on('message_ack', function (a) { if (a && a.id) { var m = findMsg(a.id); if (m) { m.sent = !!a.ok; renderMessages(false); } } });
        socket.on('message_deleted', function (p) {
            if (!p) return; deletedIds[p.chatId] = deletedIds[p.chatId] || {}; deletedIds[p.chatId][p.messageId] = true;
            msgs[p.chatId] = (msgs[p.chatId] || []).filter(function (m) { return m.id !== p.messageId; }); cacheSave(); renderMessages(false); refreshLists();
        });
        socket.on('messages_seen', function (p) {
            if (!p || !p.ids) return; p.ids.forEach(function (id) { lastSeenFromMe[id] = true; var m = findMsg(id); if (m) m.seen = true; }); renderMessages(false);
        });
        bindCallEvents();
        socket.on('gemini_done', function (p) { aiDone('gemini', p); });
        socket.on('chatgpt_done', function (p) { aiDone('chatgpt', p); });
        socket.on('gemini_progress', function () { /* стан «думає» показує таймер */ });
        socket.on('ai_status', function () { /* @-запити: відповідь надходить як звичайне повідомлення */ });
    }
    function setStatus(t) { if (ui.status) { ui.status.textContent = t || ''; ui.status.classList.toggle('hidden', !t); } }

    function normMsg(r) {
        return { id: String(r.id), chatId: r.chatId, senderEmail: cleanEmail(r.senderEmail), receiverEmail: cleanEmail(r.receiverEmail), text: r.text || '', timestamp: Number(r.timestamp) || now(),
            fileUrl: r.fileUrl || null, fileType: r.fileType || null, thumbUrl: r.thumbUrl || null, fileName: r.fileName || null, seen: !!(r.seenAt || r.seen_at || lastSeenFromMe[r.id]), sent: true };
    }
    function sortMsgs(byId) { return Object.keys(byId).map(function (k) { return byId[k]; }).sort(function (a, b) { return a.timestamp - b.timestamp; }); }
    function isDeleted(cid, id) { return !!(deletedIds[cid] && deletedIds[cid][id]); }
    function findMsg(id) { for (var c in msgs) { var l = msgs[c]; for (var i = l.length - 1; i >= 0; i--) if (l[i].id === id) return l[i]; } return null; }

    function onReceive(m) {
        if (isDeleted(m.chatId, m.id)) return;
        var list = msgs[m.chatId] = msgs[m.chatId] || [], i;
        for (i = 0; i < list.length; i++) if (list[i].id === m.id) { Object.assign(list[i], m); break; }
        if (i === list.length) list.push(m);
        list.sort(function (a, b) { return a.timestamp - b.timestamp; });
        var mine = m.senderEmail === me.email;
        var peer = mine ? m.receiverEmail : m.senderEmail;
        var viewing = tab === 'chats' && openPeer === peer && !document.hidden;
        if (!mine && !viewing) unread[m.chatId] = (unread[m.chatId] || 0) + 1;
        if (!mine && viewing) markSeen();
        if (!contacts.some(function (c) { return c.email === peer; })) loadContacts();
        cacheSave(); renderMessages(true); refreshLists(); updateNavBadge();
    }
    function markSeen() {
        if (!openPeer || document.hidden || !socket || !socket.connected) return;
        var cid = chatIdFor(me.email, openPeer); unread[cid] = 0;
        socket.emit('messages_seen', { chatId: cid, reader: me.email, peer: openPeer }); updateNavBadge();
    }

    function loadContacts() {
        emit('get_contacts', me.email, function (r) {
            if (!r || !r.success) return;
            contacts = (r.contacts || []).map(function (c) { return { email: cleanEmail(c.email), name: c.name || c.email.split('@')[0], avatarUrl: c.avatarUrl || null }; });
            cacheSave(); refreshLists();
            if (openPeer) renderChatHeader();
        });
    }
    function loadPresence() {
        emit('get_presence', { email: me.email }, function (r) {
            if (!r || !r.success) return; Object.keys(r.presence || {}).forEach(function (k) { presence[cleanEmail(k)] = r.presence[k]; });
            refreshLists(); if (openPeer) renderChatHeader();
        });
    }
    function loadMyProfile(cb) {
        emit('get_user_profile', me.email, function (p) {
            if (p) { me.name = p.name || me.name; me.avatarUrl = p.avatarUrl || me.avatarUrl; me.uid = p.uid || me.uid; }
            if (!me.uid) emit('get_my_uid', me.email, function (r) { if (r && r.success) { me.uid = r.uid; if (ui.refreshAccount) ui.refreshAccount(); } });
            if (cb) cb();
        });
    }

    // «в мережі» -> «3 хв» / «26 хв» -> після години час «16:56» (з датою, якщо не сьогодні)
    function lastSeenText(email) {
        if (typingMap[email]) return T('typing');
        var p = presence[email]; if (!p) return '';
        if (p.online) return T('online');
        var diff = now() - (p.lastSeen || 0); if (!(p.lastSeen > 0)) return '';
        if (diff < 3600000) return Math.max(1, Math.floor(diff / 60000)) + ' ' + T('min');
        var d = new Date(p.lastSeen); var t = hhmm(p.lastSeen);
        return dayKey(p.lastSeen) === dayKey(now()) ? t : two(d.getDate()) + '.' + two(d.getMonth() + 1) + ' ' + t;
    }

    // ------------------------------------------------------------------ Firebase: лише реєстрація й вхід
    function initFirebase() {
        var fc = CFG.firebase || {};
        if (!window.firebase || !fc.apiKey || !fc.projectId) return false;
        try { firebaseApp = window.firebase.apps.length ? window.firebase.app() : window.firebase.initializeApp(fc); auth = window.firebase.auth(); return true; } catch (e) { dbg(e); return false; }
    }
    function fbError(e) {
        var c = (e && e.code) || '', m = (e && e.message) || '';
        if (/api-key-not-valid|API key not valid|referer|requests-from-referer/i.test(c + ' ' + m)) return T('e_key');
        if (c === 'auth/unauthorized-domain') return T('e_domain');
        if (c === 'auth/operation-not-allowed') return T('e_googleoff');
        if (c === 'auth/popup-blocked') return T('e_popup');
        if (c === 'auth/account-exists-with-different-credential') return T('e_exists');
        if (c === 'auth/invalid-credential' || c === 'auth/user-not-found' || c === 'auth/wrong-password' || c === 'auth/invalid-login-credentials') return T('e_cred');
        if (c === 'auth/email-already-in-use') return T('e_exists');
        if (c === 'auth/weak-password') return T('e_weak');
        if (c === 'auth/invalid-email') return T('e_mail');
        if (c === 'auth/network-request-failed') return T('e_net');
        if (c === 'auth/too-many-requests') return T('e_many');
        return T('e_cfg');
    }
    function startSession(user, name) {
        me = { email: cleanEmail(user.email), name: name || user.displayName || cleanEmail(user.email).split('@')[0], avatarUrl: null, uid: null };
        if (/^#blox/i.test(location.hash || '')) tab = 'blox';      // «Вийти з гри» повертає сюди, на вкладку KishkaBlox
        cacheLoad(); loadCalls(); buildMain(); connectSocket(function () { loadMyProfile(function () { buildMainRefresh(); loadContacts(); loadPresence(); handleDeepLink(); }); });
    }
    function doLogout(silent) {
        var go = function () {
            if (auth) { try { auth.signOut(); } catch (e) { /* ignore */ } }
            if (socket) { try { socket.emit('presence_state', { email: me.email, active: false }); socket.disconnect(); } catch (e) { /* ignore */ } }
            if (call) finishCall('ended', true);
            me = null; contacts = []; msgs = {}; openPeer = null; callLog = []; buildAuth();
        };
        if (silent) go(); else confirmDlg(T('logout') + '?', go);
    }

    // ------------------------------------------------------------------ екран входу
    function buildAuth() {
        if (ui && ui.bloxTab) { ui.bloxTab.destroy(); }
        clear(root); ui = {};
        var wrap = el('div', 'auth'), card = el('div', 'card');
        var logo = el('img', 'logo'); logo.src = ICONS.kishka || 'logo_watermark.png'; logo.alt = '';
        card.appendChild(logo); card.appendChild(txt('h1', null, T('app'))); card.appendChild(txt('div', 'sub', T('sub')));
        // 1) мови
        var lr = el('div', 'langrow');
        ['uk', 'ru', 'en'].forEach(function (l) {
            var b = txt('button', l === lang ? 'on' : '', l.toUpperCase());
            b.addEventListener('click', function () { setLang(l); buildAuth(); }); lr.appendChild(b);
        });
        card.appendChild(lr);
        // 2) Google: одразу під мовами; миттєва реєстрація/вхід без листа з підтвердженням (пошту Google вже підтверджено)
        var gbtn = el('button', 'gbtn', IC.google); gbtn.type = 'button'; gbtn.appendChild(txt('span', null, T('googleBtn')));
        var gmsg = el('div', 'msgline');
        card.appendChild(gbtn);
        // 3) маленьке «або» по центру
        card.appendChild(txt('div', 'orword', T('orWord')));
        // 4) звичайна форма — як було
        var mode = 'login', tabs = el('div', 'tabs2'), b1 = txt('button', 'on', T('login')), b2 = txt('button', '', T('register'));
        tabs.appendChild(b1); tabs.appendChild(b2); card.appendChild(tabs);
        var fName = el('input', 'fld hidden'); fName.placeholder = T('name'); fName.maxLength = 40; fName.autocomplete = 'name';
        var fMail = el('input', 'fld'); fMail.type = 'email'; fMail.placeholder = T('email'); fMail.autocomplete = 'email'; fMail.autocapitalize = 'off';
        var fPass = el('input', 'fld'); fPass.type = 'password'; fPass.placeholder = T('pass'); fPass.autocomplete = 'current-password';
        var pwrow = el('div', 'pwrow'), eye = el('button', 'eye'); eye.type = 'button'; eye.innerHTML = IC.eye;
        eye.addEventListener('click', function () { var show = fPass.type === 'password'; fPass.type = show ? 'text' : 'password'; eye.innerHTML = show ? IC.eyeoff : IC.eye; });
        pwrow.appendChild(fPass); pwrow.appendChild(eye);
        var go = txt('button', 'btn full', T('enter')), msg = el('div', 'msgline');
        card.appendChild(fName); card.appendChild(fMail); card.appendChild(pwrow); card.appendChild(go); card.appendChild(msg);
        function setMode(m) {
            mode = m; b1.className = m === 'login' ? 'on' : ''; b2.className = m === 'register' ? 'on' : '';
            fName.classList.toggle('hidden', m === 'login'); go.textContent = m === 'login' ? T('enter') : T('create'); msg.textContent = '';
        }
        b1.addEventListener('click', function () { setMode('login'); }); b2.addEventListener('click', function () { setMode('register'); });
        var busy = false;
        function submit() {
            if (busy) return; var mail = cleanEmail(fMail.value), pw = fPass.value, nm = fName.value.trim();
            if (!mail || !pw || (mode === 'register' && !nm)) { msg.className = 'msgline'; msg.textContent = T('e_empty'); return; }
            if (!auth && !initFirebase()) { msg.className = 'msgline'; msg.textContent = T('e_cfg'); return; }
            busy = true; go.disabled = true; gbtn.disabled = true; msg.className = 'msgline info'; msg.textContent = T('connecting');
            var p = mode === 'login' ? auth.signInWithEmailAndPassword(mail, pw) : auth.createUserWithEmailAndPassword(mail, pw);
            p.then(function (cr) { busy = false; go.disabled = false; gbtn.disabled = false; startSession(cr.user, mode === 'register' ? nm : null); })
                .catch(function (e) { busy = false; go.disabled = false; gbtn.disabled = false; msg.className = 'msgline'; msg.textContent = fbError(e); });
        }
        go.addEventListener('click', submit);
        fPass.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
        gbtn.addEventListener('click', function () {
            if (busy) return;
            if (!auth && !initFirebase()) { msg.className = 'msgline'; msg.textContent = T('e_cfg'); return; }
            busy = true; go.disabled = true; gbtn.disabled = true; msg.className = 'msgline info'; msg.textContent = T('connecting');
            googleSignIn(function (res) {
                busy = false; go.disabled = false; gbtn.disabled = false;
                if (res.user) { startSession(res.user, null); return; }
                msg.className = res.silent ? 'msgline info' : 'msgline'; msg.textContent = res.silent ? '' : (res.error || '');
            });
        });
        var apk = el('div', 'sub'); apk.style.marginTop = '14px';
        var a = txt('a', null, T('getApp')); a.href = CFG.apk || '#'; a.style.color = 'var(--p)'; apk.appendChild(a); card.appendChild(apk);
        wrap.appendChild(card); root.appendChild(wrap); void gmsg;
    }
    // Вхід через Google (Firebase). Спершу спливаюче вікно; якщо браузер його не дозволяє (деякі планшети й телефони) — перехід на сторінку Google й назад.
    function googleSignIn(cb) {
        var provider = new window.firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        auth.signInWithPopup(provider).then(function (cr) { cb({ user: cr.user }); }).catch(function (e) {
            var c = (e && e.code) || '';
            if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request' || c === 'auth/user-cancelled') { cb({ silent: true }); return; }
            if (c === 'auth/popup-blocked' || c === 'auth/operation-not-supported-in-this-environment' || c === 'auth/web-storage-unsupported') {
                try { auth.signInWithRedirect(provider); return; } catch (x) { /* нижче покажемо помилку */ }
            }
            cb({ error: fbError(e) });
        });
    }
    function setLang(l) { lang = l; try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* ignore */ } document.documentElement.lang = l; }

    // ------------------------------------------------------------------ головний екран (6 вкладок, як у застосунку)
    function buildMain() {
        clear(root);
        var app = el('div', 'app'); ui.app = app;
        ui.status = el('div', 'banner hidden'); app.appendChild(ui.status);
        ui.main = el('div', 'main'); app.appendChild(ui.main);
        var nav = el('div', 'nav'); ui.nav = nav;
        function navBtn(id, label, iconHtml, img) {
            var b = el('button'); b.dataset.tab = id;
            var ind = el('span', 'ind');
            if (img) { var im = el('img'); im.src = img; im.alt = ''; ind.appendChild(im); } else ind.innerHTML = iconHtml;
            b.appendChild(ind); b.appendChild(txt('span', null, label));
            b.addEventListener('click', function () { setTab(id); }); nav.appendChild(b); return b;
        }
        navBtn('chats', T('chats'), IC.chat); navBtn('calls', T('calls'), IC.call);
        navBtn('gemini', T('gemini'), '', ICONS.gemini); navBtn('chatgpt', T('chatgpt'), '', ICONS.chatgpt);
        navBtn('blox', T('blox'), '', ICONS.kishkablox); navBtn('account', T('account'), IC.user);
        app.appendChild(nav); root.appendChild(app);
        document.title = T('app');
        setTab(tab); updateNavBadge();
    }
    function buildMainRefresh() { if (ui.refreshAccount) ui.refreshAccount(); refreshLists(); }
    function setTab(t) {
        if (ui.bloxTab) { ui.bloxTab.destroy(); ui.bloxTab = null; }
        tab = t; var bs = ui.nav.querySelectorAll('button');
        for (var i = 0; i < bs.length; i++) bs[i].className = bs[i].dataset.tab === t ? 'on' : '';
        ui.app.classList.remove('inpane'); clear(ui.main); ui.list = null; ui.msgs = null; ui.head = null; ui.refreshAccount = null; ui.refreshCalls = null;
        if (t === 'chats') buildChatsTab(); else if (t === 'calls') buildCallsTab(); else if (t === 'gemini' || t === 'chatgpt') buildAiTab(t); else if (t === 'blox') buildBloxTab(); else buildAccountTab();
    }
    function updateNavBadge() {
        var total = 0; Object.keys(unread).forEach(function (k) { total += unread[k] || 0; });
        var holder = ui.nav && ui.nav.querySelector('button[data-tab="chats"] .ind'); if (!holder) return;
        var old = holder.querySelector('i'); if (old) holder.removeChild(old);
        if (total > 0) holder.appendChild(txt('i', null, total > 99 ? '99+' : String(total)));
    }
    function refreshLists() { if (tab === 'chats' && ui.list) renderContactList(); if (tab === 'chats' && openPeer) renderChatHeader(); if (tab === 'calls' && ui.refreshCalls) ui.refreshCalls(); }

    // ------------------------------------------------------------------ вкладка «Чати»
    var onlyUnread = false;
    function lastMsgOf(email) { var l = msgs[chatIdFor(me.email, email)]; return l && l.length ? l[l.length - 1] : null; }
    function previewOf(m) {
        if (!m) return ''; if (m.fileUrl) return (m.fileType === 'video' ? 'Video' : (m.fileType === 'file' ? (m.fileName || T('file')) : 'Photo')) + (m.text ? ': ' + m.text : '');
        return m.text;
    }
    function buildChatsTab() {
        var side = el('div', 'side'), top = el('div', 'topbar');
        top.appendChild(txt('h2', 'brand', 'Kishka Messenger'));
        var add = el('button', 'iconbtn', IC.padd); add.title = T('addContact'); add.addEventListener('click', addContactDialog); top.appendChild(add);
        side.appendChild(top);
        var chips = el('div', 'chips');
        [[false, T('all')], [true, T('unread')]].forEach(function (c) {
            var b = txt('button', 'chip' + (onlyUnread === c[0] ? ' on' : ''), c[1]);
            b.addEventListener('click', function () {
                onlyUnread = c[0]; var cs = chips.querySelectorAll('button');
                for (var i = 0; i < cs.length; i++) cs[i].className = 'chip' + (((i === 1) === onlyUnread) ? ' on' : '');
                renderContactList();
            });
            chips.appendChild(b);
        });
        side.appendChild(chips);
        ui.list = el('div', 'list'); side.appendChild(ui.list); ui.main.appendChild(side);
        ui.pane = el('div', 'pane'); ui.main.appendChild(ui.pane);
        renderContactList();
        if (openPeer) openChat(openPeer); else { ui.pane.classList.add('empty'); ui.pane.appendChild(txt('div', 'empty', T('noMsgs'))); }
    }
    function dotAv(c, cls) {
        var wrap = el('div', 'avwrap'), av = el('img', cls || 'av'); av.src = avatarOf(c); av.alt = ''; av.onerror = function () { av.src = ICONS.kishka; };
        wrap.appendChild(av); if (presence[c.email] && presence[c.email].online) wrap.appendChild(el('span', 'dotonline')); return wrap;
    }
    function listTime(ts) { return dayKey(ts) === dayKey(now()) ? hhmm(ts) : dayLabel(ts); }
    function renderContactList() {
        var sc = ui.list.scrollTop; clear(ui.list);
        var arr = contacts.filter(function (c) { return !onlyUnread || (unread[chatIdFor(me.email, c.email)] || 0) > 0; }).sort(function (a, b) {
            var la = lastMsgOf(a.email), lb = lastMsgOf(b.email), ta = la ? la.timestamp : 0, tb = lb ? lb.timestamp : 0;
            return tb - ta || a.name.localeCompare(b.name);
        });
        if (!arr.length) { ui.list.appendChild(txt('div', 'empty', contacts.length ? T('unreadEmpty') : T('noContacts'))); return; }
        arr.forEach(function (c) {
            var row = el('div', 'row' + (openPeer === c.email ? ' sel' : ''));
            var mid = el('div', 'mid'), lm = lastMsgOf(c.email), un = unread[chatIdFor(me.email, c.email)] || 0;
            mid.appendChild(txt('div', 'nm', c.name));
            var isTyping = !!typingMap[c.email];
            mid.appendChild(txt('div', 'sb' + (isTyping ? ' typing' : (un > 0 ? ' unread' : '')), isTyping ? T('typing') : (previewOf(lm) || lastSeenText(c.email))));
            var meta = el('div', 'meta'); if (lm) meta.appendChild(txt('div', null, listTime(lm.timestamp)));
            if (un) meta.appendChild(txt('span', 'badge', un > 99 ? '99+' : String(un)));
            row.appendChild(dotAv(c)); row.appendChild(mid); row.appendChild(meta);
            row.addEventListener('click', function () { openChat(c.email); });
            attachLongPress(row, function (x, y) { contactMenu(c, x, y); });
            ui.list.appendChild(row);
        });
        ui.list.scrollTop = sc;
    }
    function contactMenu(c, x, y) {
        ctxMenu(x, y, [{ icon: IC.trash, label: T('delContact'), cls: 'red', fn: function () {
            confirmDlg(T('confirmDelContact'), function () {
                emit('delete_contact', { myEmail: me.email, contactEmail: c.email }, function () { contacts = contacts.filter(function (z) { return z.email !== c.email; }); if (openPeer === c.email) { openPeer = null; setTab('chats'); } else refreshLists(); });
            }, true);
        } }]);
    }
    function addContactDialog() {
        var body = el('div'); var inp = el('input', 'fld'); inp.placeholder = T('addBy'); inp.autocapitalize = 'off'; body.appendChild(inp);
        var msg = el('div', 'msgline'); body.appendChild(msg);
        var ov = dialog(T('addContact'), body, [{ label: T('cancel'), cls: 'text' }, { label: T('add'), cls: '', fn: function () {} }]);
        var addBtn = ov.querySelectorAll('.btn')[1];
        var fresh = addBtn.cloneNode(true); addBtn.parentNode.replaceChild(fresh, addBtn);
        fresh.addEventListener('click', function () {
            var v = inp.value.trim(); if (!v) return;
            var done = function (r) {
                if (r && r.success) { if (ov.parentNode) ov.parentNode.removeChild(ov); loadContacts(); if (r.contact && r.contact.email) setTimeout(function () { openChat(cleanEmail(r.contact.email)); }, 400); return; }
                msg.textContent = r && r.code === 'not_found' ? T('notFound') : (r && r.code === 'invalid' ? T('cantSelf') : T('netErr'));
            };
            if (/^\d{1,12}$/.test(v)) emit('add_contact_by_uid', { myEmail: me.email, uid: Number(v) }, done);
            else emit('add_contact', { myEmail: me.email, targetEmail: v }, function (r) { if (r && r.success && !r.contact) r.contact = { email: v }; done(r); });
        });
        inp.focus();
    }

    function openChat(email) {
        openPeer = email; var c = contacts.filter(function (z) { return z.email === email; })[0] || { email: email, name: email.split('@')[0] };
        var cid = chatIdFor(me.email, email);
        if (tab !== 'chats') { setTab('chats'); return; }
        ui.app.classList.add('inpane'); clear(ui.pane); ui.pane.classList.remove('empty');
        var v = el('div', 'chatview'), head = el('div', 'chathead'); ui.head = head;
        var back = el('button', 'iconbtn', IC.back); back.title = T('close'); back.addEventListener('click', function () { openPeer = null; ui.app.classList.remove('inpane'); if (socket) socket.emit('leave_chat', cid); setTab('chats'); });
        head.appendChild(back); var av = el('img', 'av sm'); av.alt = ''; head.appendChild(av);
        var who = el('div', 'who'); head.appendChild(who);
        var callb = el('button', 'iconbtn', IC.call); callb.title = T('callBtn'); callb.addEventListener('click', function () { startCall(email); }); head.appendChild(callb);
        var menu = el('button', 'iconbtn', IC.dots); menu.addEventListener('click', function () { var r = menu.getBoundingClientRect(); contactMenu(c, r.right - 220, r.bottom); }); head.appendChild(menu);
        v.appendChild(head);
        ui.msgs = el('div', 'msgs'); v.appendChild(ui.msgs);
        v.appendChild(buildComposer(c, cid)); ui.pane.appendChild(v);
        renderChatHeader(); renderMessages(true);
        unread[cid] = 0; updateNavBadge(); renderContactList();
        if (socket && socket.connected) socket.emit('join_chat', { chatId: cid });
        emit('sync_deleted', { email: me.email, since: 0 }, function (r) {
            if (!r || !r.success) return; (r.deleted || []).forEach(function (d) { deletedIds[d.chatId] = deletedIds[d.chatId] || {}; deletedIds[d.chatId][d.id] = true; });
        });
    }
    function renderChatHeader() {
        if (!ui.head || !openPeer) return; var c = contacts.filter(function (z) { return z.email === openPeer; })[0] || { email: openPeer, name: openPeer.split('@')[0] };
        ui.head.querySelector('img').src = avatarOf(c); var who = ui.head.querySelector('.who'); clear(who);
        var cls = typingMap[openPeer] ? 'typing' : (presence[openPeer] && presence[openPeer].online ? 'on' : '');
        who.appendChild(txt('b', null, c.name)); who.appendChild(txt('span', cls, lastSeenText(openPeer)));
    }
    function renderMessages(stick) {
        if (!ui.msgs || !openPeer) return; var cid = chatIdFor(me.email, openPeer), list = (msgs[cid] || []).filter(function (m) { return !isDeleted(cid, m.id); });
        // записи про дзвінки з цим співрозмовником показуються в хронології чату (як у застосунку)
        var items = list.map(function (m) { return { t: m.timestamp, m: m }; });
        callLog.forEach(function (r) { if (r.peer === openPeer) items.push({ t: r.startedAt, rec: r }); });
        items.sort(function (a, b) { return a.t - b.t; });
        var box = ui.msgs, atEnd = stick || (box.scrollHeight - box.scrollTop - box.clientHeight < 90); clear(box);
        if (!items.length) box.appendChild(txt('div', 'sys', T('noMsgs')));
        var lastDay = '';
        items.forEach(function (it) {
            var dk = dayKey(it.t); if (dk !== lastDay) { lastDay = dk; box.appendChild(txt('div', 'day', dayLabel(it.t))); }
            if (it.rec) {
                var bad = isBadCall(it.rec), cr = el('div', 'callrec' + (bad ? ' bad' : ''), it.rec.status === 'missed' ? IC.missed : (it.rec.dir === 'out' ? IC.made : IC.received));
                cr.appendChild(txt('span', null, callStatusText(it.rec) + ' \u00b7 ' + hhmm(it.rec.startedAt))); box.appendChild(cr); return;
            }
            var m = it.m, mine = m.senderEmail === me.email, b = el('div', 'b ' + (mine ? 'me' : 'th'));
            if (m.fileUrl) {
                var u = absUrl(m.fileUrl);
                if (m.fileType === 'video') { var vd = el('video'); vd.controls = true; vd.preload = 'metadata'; vd.src = u; if (m.thumbUrl) vd.poster = absUrl(m.thumbUrl); b.appendChild(vd); }
                else if (m.fileType === 'file') { var a = el('a', 'file'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.appendChild(el('span', 'ficon', IC.file)); a.appendChild(txt('span', null, m.fileName || T('file'))); b.appendChild(a); }
                else { var im = el('img', 'pic'); im.src = absUrl(m.thumbUrl) || u; im.alt = ''; im.addEventListener('click', function () { window.open(u, '_blank', 'noopener'); }); b.appendChild(im); }
            }
            if (m.text) b.appendChild(document.createTextNode(m.text));
            var tm = el('div', 'tm'); tm.appendChild(txt('span', null, hhmm(m.timestamp)));
            if (mine) { var tk = el('span', m.seen ? 'tick seen' : 'tick', m.seen ? IC.ticks : IC.tick); if (!m.sent) tk.style.opacity = '.45'; tm.appendChild(tk); }
            b.appendChild(tm);
            attachLongPress(b, function (x, y) { msgMenu(m, mine, x, y); });
            box.appendChild(b);
        });
        if (atEnd) box.scrollTop = box.scrollHeight;
    }
    function msgMenu(m, mine, x, y) {
        var items = [];
        if (m.text) items.push({ icon: IC.copy, label: T('copy'), fn: function () { copyText(m.text); } });
        if (m.fileUrl) items.push({ icon: IC.down, label: T('download'), fn: function () { window.open(absUrl(m.fileUrl), '_blank', 'noopener'); } });
        if (mine) items.push({ icon: IC.trash, label: T('del'), cls: 'red', fn: function () {
            confirmDlg(T('confirmDel'), function () { emit('delete_message', { messageId: m.id, chatId: m.chatId, requesterEmail: me.email }); }, true);
        } });
        if (items.length) ctxMenu(x, y, items);
    }
    function copyText(t) { try { navigator.clipboard.writeText(t); toast(T('copied')); } catch (e) { var ta = el('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (x) { /* ignore */ } document.body.removeChild(ta); toast(T('copied')); } }

    var ctxEl = null;
    function ctxMenu(x, y, items) {
        closeCtx(); var m = el('div', 'ctx');
        items.forEach(function (it) { var b = el('button', it.cls || ''); b.appendChild(el('span', 'ic', it.icon)); b.appendChild(txt('span', null, it.label)); b.addEventListener('click', function () { closeCtx(); it.fn(); }); m.appendChild(b); });
        document.body.appendChild(m); var w = m.offsetWidth, h = m.offsetHeight;
        m.style.left = Math.max(6, Math.min(x, window.innerWidth - w - 6)) + 'px'; m.style.top = Math.max(6, Math.min(y, window.innerHeight - h - 6)) + 'px'; ctxEl = m;
        setTimeout(function () { document.addEventListener('click', closeCtx, { once: true }); }, 0);
    }
    function closeCtx() { if (ctxEl && ctxEl.parentNode) ctxEl.parentNode.removeChild(ctxEl); ctxEl = null; }
    // довге натискання (телефон) або права кнопка миші
    function attachLongPress(node, fn) {
        var t = null, sx = 0, sy = 0;
        node.addEventListener('contextmenu', function (e) { e.preventDefault(); fn(e.clientX, e.clientY); });
        node.addEventListener('touchstart', function (e) { var p = e.touches[0]; sx = p.clientX; sy = p.clientY; t = setTimeout(function () { t = null; fn(sx, sy); }, 480); }, { passive: true });
        node.addEventListener('touchmove', function (e) { var p = e.touches[0]; if (Math.abs(p.clientX - sx) > 10 || Math.abs(p.clientY - sy) > 10) { clearTimeout(t); t = null; } }, { passive: true });
        node.addEventListener('touchend', function () { clearTimeout(t); t = null; });
    }

    // ------------------------------------------------------------------ поле вводу, файли, @gemini / @chatgpt
    var MENTIONS = [{ id: 'gemini', label: 'Gemini' }, { id: 'chatgpt', label: 'ChatGPT' }];
    function buildComposer(c, cid) {
        var comp = el('div', 'composer');
        var fileIn = el('input'); fileIn.type = 'file'; fileIn.multiple = true; fileIn.className = 'hidden';
        var clip = el('button', 'iconbtn', IC.clip); clip.title = T('attach'); clip.addEventListener('click', function () { fileIn.click(); });
        var ta = el('textarea'); ta.rows = 1; ta.placeholder = T('typeMsg');
        var send = el('button', 'iconbtn send', IC.send); send.title = T('send'); send.disabled = true;
        var pop = el('div', 'mention hidden');
        MENTIONS.forEach(function (m) {
            var row = el('div'); var im = el('img'); im.src = ICONS[m.id]; im.alt = ''; row.appendChild(im); row.appendChild(txt('span', null, '@' + m.id));
            row.addEventListener('mousedown', function (e) { e.preventDefault(); ta.value = ta.value.replace(/@\w*$/, '@' + m.id + ' '); pop.classList.add('hidden'); ta.focus(); });
            pop.appendChild(row);
        });
        var typingSent = false, typingTimer = null;
        function setTyping(on) { if (on === typingSent) return; typingSent = on; emit('typing', { from: me.email, to: c.email, isTyping: on }); }
        ta.addEventListener('input', function () {
            ta.style.height = 'auto'; ta.style.height = Math.min(130, ta.scrollHeight) + 'px'; send.disabled = !ta.value.trim();
            pop.classList.toggle('hidden', !/(^|\s)@\w*$/.test(ta.value));
            setTyping(ta.value.length > 0); clearTimeout(typingTimer); typingTimer = setTimeout(function () { setTyping(false); }, 3000);
        });
        ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); doSend(); } });
        function doSend() {
            var t = ta.value.trim(); if (!t) return; ta.value = ''; ta.style.height = 'auto'; send.disabled = true; pop.classList.add('hidden'); setTyping(false);
            sendMessage(c, t, null);
            var mm = /(^|\s)@(gemini|chatgpt)\b/i.exec(t);
            if (mm) emit('ai_mention', { asker: me.email, peer: c.email, provider: mm[2].toLowerCase(), question: t.replace(/@(gemini|chatgpt)\b/ig, '').trim() || t, lang: lang, name: me.name }, function () { /* відповідь прийде як повідомлення */ });
        }
        send.addEventListener('click', doSend);
        fileIn.addEventListener('change', function () { Array.prototype.forEach.call(fileIn.files, function (f) { uploadAndSend(c, f); }); fileIn.value = ''; });
        comp.appendChild(clip); comp.appendChild(ta); comp.appendChild(send); comp.appendChild(fileIn); comp.appendChild(pop);
        return comp;
    }
    function sendMessage(c, text, file) {
        var cid = chatIdFor(me.email, c.email);
        var m = { id: uid8(), chatId: cid, senderEmail: me.email, receiverEmail: c.email, text: text || '', timestamp: now(), fileUrl: file ? file.url : null, fileType: file ? file.type : null, thumbUrl: null, fileName: file ? file.name : null, seen: false, sent: false };
        (msgs[cid] = msgs[cid] || []).push(m); cacheSave(); renderMessages(true); renderContactList();
        var payload = { id: m.id, chatId: cid, senderEmail: me.email, receiverEmail: c.email, text: m.text, timestamp: m.timestamp, fileUrl: m.fileUrl, fileType: m.fileType, fileName: m.fileName };
        var tries = 0;
        (function attempt() {
            if (m.sent || tries > 6) return; tries++;
            if (socket && socket.connected) socket.emit('send_message', payload);
            setTimeout(attempt, 4000);
        })();
    }
    function uploadAndSend(c, f) {
        var mime = f.type || 'application/octet-stream', type = /^image\//.test(mime) ? 'image' : (/^video\//.test(mime) ? 'video' : 'file');
        toast(T('file') + ': ' + f.name);
        fetch(SERVER + '/upload?mime=' + encodeURIComponent(mime) + '&name=' + encodeURIComponent(f.name), { method: 'POST', headers: { 'Content-Type': mime, 'X-Kishka-Email': me.email }, body: f })
            .then(function (r) { return r.json(); })
            .then(function (j) { if (!j || !j.success) throw new Error('upload'); sendMessage(c, '', { url: j.url, type: type, name: j.name || f.name }); })
            .catch(function () { notice(T('uploadFail')); });
    }

    // ------------------------------------------------------------------ вкладки Gemini / ChatGPT
    var ai = { gemini: { msgs: [], models: [], model: '', busy: false, t0: 0, timer: null, loaded: false }, chatgpt: { msgs: [], models: [], model: '', busy: false, t0: 0, timer: null, loaded: false } };
    function buildAiTab(p) {
        var st = ai[p], pane = el('div', 'pane full aipane'); ui.main.appendChild(pane);
        var top = el('div', 'aitop'), av = el('img', 'av sm'); av.src = ICONS[p]; av.alt = ''; top.appendChild(av);
        top.appendChild(txt('b', null, p === 'gemini' ? 'Gemini' : 'ChatGPT'));
        var sel = el('select'); top.appendChild(sel);
        var clr = el('button', 'iconbtn', IC.broom); clr.title = T('clearMem'); top.appendChild(clr); pane.appendChild(top);
        var box = el('div', 'msgs'); pane.appendChild(box); st.box = box; st.sel = sel;
        var comp = el('div', 'composer'), ta = el('textarea'); ta.rows = 1; ta.placeholder = T('askAi');
        var send = el('button', 'iconbtn send', IC.send); comp.appendChild(ta); comp.appendChild(send); pane.appendChild(comp);
        function fillModels() {
            clear(sel); st.models.forEach(function (m) { var o = el('option'); o.value = m.id; o.textContent = m.label || m.id; if (m.id === st.model) o.selected = true; sel.appendChild(o); });
        }
        sel.addEventListener('change', function () { st.model = sel.value; });
        function doSend() {
            var t = ta.value.trim(); if (!t || st.busy) return; ta.value = ''; ta.style.height = 'auto';
            st.msgs.push({ role: 'user', text: t, timestamp: now() }); st.busy = true; st.t0 = now(); renderAi(p);
            emit(p + '_send', { email: me.email, name: me.name, text: t, model: st.model || undefined, lang: lang }, function (r) { if (r && r.success === false && !r.cancelled) aiFail(p, r.error); });
            clearInterval(st.timer); st.timer = setInterval(function () { renderAi(p); }, 1000);
        }
        send.addEventListener('click', doSend);
        ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(130, ta.scrollHeight) + 'px'; });
        ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); doSend(); } });
        clr.addEventListener('click', function () { confirmDlg(T('clearMem') + '?', function () { emit(p + '_clear', me.email, function () { st.msgs = []; renderAi(p); }); }); });
        renderAi(p);
        if (!st.models.length) emit(p + '_get_models', function (r) { if (r && r.success) { st.models = r.models || []; st.model = st.model || r.defaultModel || (st.models[0] && st.models[0].id) || ''; fillModels(); } else fillModels(); }); else fillModels();
        emit(p + '_get_history', me.email, function (r) { if (r && r.success) { st.msgs = r.messages || []; st.loaded = true; renderAi(p); } });
        emit(p + '_get_status', me.email, function (r) { if (r && r.busy && !st.busy) { st.busy = true; st.t0 = r.startedAt || now(); clearInterval(st.timer); st.timer = setInterval(function () { renderAi(p); }, 1000); renderAi(p); } });
    }
    function renderAi(p) {
        var st = ai[p]; if (!st.box || tab !== p) return; var box = st.box; clear(box);
        if (!st.msgs.length && !st.busy) box.appendChild(txt('div', 'empty', T('askAi')));
        st.msgs.forEach(function (m) {
            var mine = m.role === 'user', b = el('div', 'b ' + (mine ? 'me' : 'th'));
            if (m.imageUrl) { var im = el('img', 'pic'); im.src = absUrl(m.imageUrl); im.alt = ''; im.addEventListener('click', function () { window.open(absUrl(m.imageUrl), '_blank', 'noopener'); }); b.appendChild(im); }
            if (m.text) b.appendChild(document.createTextNode(m.text));
            var tm = el('div', 'tm'); tm.appendChild(txt('span', null, hhmm(m.timestamp || now()))); b.appendChild(tm); box.appendChild(b);
        });
        if (st.busy) {
            var th = el('div', 'thinking'); th.appendChild(txt('span', null, T('thinking') + ' ' + Math.max(0, Math.floor((now() - st.t0) / 1000)) + ' ' + T('sec')));
            var sb = el('button', 'stopbtn'); sb.title = T('stop'); sb.addEventListener('click', function () { emit(p + '_cancel', me.email); }); th.appendChild(sb); box.appendChild(th);
        }
        box.scrollTop = box.scrollHeight;
    }
    function aiDone(p, payload) {
        var st = ai[p]; st.busy = false; clearInterval(st.timer);
        if (payload && payload.success && payload.reply) st.msgs.push(payload.reply);
        else if (payload && !payload.cancelled) aiFail(p, payload.error);
        renderAi(p);
    }
    function aiFail(p, err) { var st = ai[p]; st.busy = false; clearInterval(st.timer); renderAi(p); notice(err || T('netErr')); }

    // ------------------------------------------------------------------ вкладка KishkaBlox
    // Вкладка KishkaBlox — та сама, що у застосунку (web/messenger-blox.js): вхід за ніком, друзі, плитки ігор, запуск гри. Не окремий сайт.
    function buildBloxTab() {
        var host = el('div', 'pane bloxhost'); ui.main.appendChild(host);
        if (!window.KishkaBloxTab) { host.appendChild(txt('div', 'empty', T('netErr'))); return; }
        ui.bloxTab = window.KishkaBloxTab.build(host, {
            el: el, txt: txt, clear: clear, lang: function () { return lang; },
            email: me.email, name: me.name, avatarUrl: me.avatarUrl ? absUrl(me.avatarUrl) : '',
            cfg: CFG, emit: emit, notice: notice, dialog: dialog
        });
    }

    // ------------------------------------------------------------------ вкладка «Акаунт» (як AccountTab у застосунку)
    function profileLink() { return me && me.uid ? String(CFG.site || '').replace(/\/+$/, '') + '/ID/' + me.uid : ''; }
    function shareProfile() {
        var link = profileLink(); if (!link) { toast(T('connecting')); return; }
        if (navigator.share) navigator.share({ title: 'Kishka Messenger', text: me.name, url: link }).catch(function () { }); else copyText(link);
    }
    function buildAccountTab() {
        var pane = el('div', 'pane full'), top = el('div', 'topbar'); top.appendChild(txt('h2', null, T('accountSettings')));
        var shb = el('button', 'iconbtn', IC.share); shb.title = T('share'); shb.addEventListener('click', shareProfile); top.appendChild(shb); pane.appendChild(top);
        var acc = el('div', 'acc'); pane.appendChild(acc); ui.main.appendChild(pane);
        function render() {
            clear(acc); var col = el('div', 'col'); acc.appendChild(col);
            var av = el('img', 'av lg'); av.src = avatarOf(me); av.alt = ''; av.onerror = function () { av.src = ICONS.kishka; }; col.appendChild(av);
            var file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.className = 'hidden';
            var ch = txt('button', 'btn ghost', T('choosePhoto')); ch.addEventListener('click', function () { file.click(); }); col.appendChild(ch); col.appendChild(file);
            file.addEventListener('change', function () {
                var f = file.files[0]; if (!f) return;
                fetch(SERVER + '/upload?mime=' + encodeURIComponent(f.type || 'image/jpeg') + '&name=avatar', { method: 'POST', headers: { 'Content-Type': f.type || 'image/jpeg', 'X-Kishka-Email': me.email }, body: f })
                    .then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.success) throw new Error('u'); me.avatarUrl = j.url; emit('register_or_update_user', { email: me.email, name: me.name, avatarUrl: j.url }); render(); })
                    .catch(function () { notice(T('uploadFail')); });
            });
            var lr = el('div', 'langrow');
            ['uk', 'ru', 'en'].forEach(function (l) { var b = txt('button', l === lang ? 'on' : '', l.toUpperCase()); b.addEventListener('click', function () { setLang(l); buildMain(); }); lr.appendChild(b); });
            col.appendChild(lr);
            var inv = el('button', 'btn ghost', IC.padd); inv.appendChild(txt('span', null, T('invite'))); inv.addEventListener('click', shareProfile); col.appendChild(inv);
            var nm = el('input', 'fld'); nm.value = me.name; nm.maxLength = 40; nm.placeholder = T('yourName'); col.appendChild(nm);
            col.appendChild(txt('div', 'idline', T('email') + ': ' + me.email));
            var idl = el('div', 'idline'); idl.appendChild(txt('b', null, T('yourId') + ': ' + (me.uid || '\u2026'))); col.appendChild(idl);
            var link = profileLink();
            if (link) {
                var lb = el('div', 'linkbox'), inp = el('input'); inp.readOnly = true; inp.value = link; lb.appendChild(inp);
                var cp = el('button', 'iconbtn', IC.copy); cp.title = T('copyLink'); cp.addEventListener('click', function () { copyText(link); }); lb.appendChild(cp); col.appendChild(lb);
            }
            var sv = txt('button', 'btn full', T('saveChanges')); sv.style.marginTop = '0'; sv.addEventListener('click', function () { var v = nm.value.trim(); if (!v) return; me.name = v; emit('register_or_update_user', { email: me.email, name: v, avatarUrl: me.avatarUrl || undefined }); toast(T('save')); });
            col.appendChild(sv);
            col.appendChild(txt('div', 'idline', T('callsApp')));
            col.appendChild(txt('div', 'idline', 'Web ' + (WEB_BUILD.indexOf('__') === 0 ? 'dev' : WEB_BUILD)));
            var out = el('button', 'btn ghost full', IC.out); out.style.marginTop = '0'; out.appendChild(txt('span', null, T('logout'))); out.addEventListener('click', function () { doLogout(false); }); col.appendChild(out);
        }
        ui.refreshAccount = render; render();
    }

    // ------------------------------------------------------------------ голосові дзвінки (протокол і кодек — як у застосунку Android)
    // Сигналізація: start_call / answer_call / reject_call / end_call, події incoming_call_<пошта>, call_answered_<пошта>, call_rejected_<пошта>,
    // call_ended_<пошта>, call_busy_<пошта>, call_unavailable_<пошта>. Голос: кадри по 40 мс (IMA ADPCM, 16 кГц) у base64 — подія voice_chunk
    // (отримання — voice_chunk_<пошта>). Застосунок Android сам переходить на цей шлях, коли співрозмовник не підключений до каналу Kishka-call.
    var VRATE = 16000, VFRAME = 640;
    var STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796,
        876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
    var IDXT = [-1, -1, -1, -1, 2, 4, 6, 8, -1, -1, -1, -1, 2, 4, 6, 8];
    function clampI(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
    function adpcmEncodeSample(st, sample) {
        var step = STEP[st.index], diff = sample - st.predictor, code = 0;
        if (diff < 0) { code = 8; diff = -diff; }
        var vpdiff = step >> 3, temp = step;
        if (diff >= temp) { code |= 4; diff -= temp; vpdiff += temp; }
        temp >>= 1;
        if (diff >= temp) { code |= 2; diff -= temp; vpdiff += temp; }
        temp >>= 1;
        if (diff >= temp) { code |= 1; vpdiff += temp; }
        if (code & 8) st.predictor -= vpdiff; else st.predictor += vpdiff;
        st.predictor = clampI(st.predictor, -32768, 32767);
        st.index = clampI(st.index + IDXT[code], 0, 88);
        return code;
    }
    // Пакет: [0]=0x4B [1]=код частоти (1=16000, 2=24000) [2..3]=номер [4..5]=предиктор [6]=індекс кроку [7..]=семпли по 4 біти
    function encodePacket(rateCode, seq, pcm, count, st) {
        var n = count - (count % 2), out = new Uint8Array(7 + n / 2);
        out[0] = 0x4B; out[1] = rateCode; out[2] = (seq >> 8) & 255; out[3] = seq & 255; out[4] = (st.predictor >> 8) & 255; out[5] = st.predictor & 255; out[6] = st.index;
        var pos = 7;
        for (var i = 0; i < n; i += 2) { var lo = adpcmEncodeSample(st, pcm[i]), hi = adpcmEncodeSample(st, pcm[i + 1]); out[pos++] = lo | (hi << 4); }
        return out;
    }
    function decodePacket(b) {
        if (!b || b.length <= 7 || b[0] !== 0x4B) return null;
        var predictor = ((b[4] << 8) | b[5]) << 16 >> 16, index = clampI(b[6], 0, 88);
        var out = new Int16Array((b.length - 7) * 2), o = 0;
        for (var i = 7; i < b.length; i++) {
            var v = b[i];
            for (var half = 0; half < 2; half++) {
                var code = half === 0 ? (v & 15) : ((v >> 4) & 15), step = STEP[index], vpdiff = step >> 3;
                if (code & 4) vpdiff += step;
                if (code & 2) vpdiff += step >> 1;
                if (code & 1) vpdiff += step >> 2;
                if (code & 8) predictor -= vpdiff; else predictor += vpdiff;
                predictor = clampI(predictor, -32768, 32767); index = clampI(index + IDXT[code], 0, 88); out[o++] = predictor;
            }
        }
        return out;
    }
    function packetRate(b) { if (!b || b.length <= 7 || b[0] !== 0x4B) return 0; return b[1] === 2 ? 24000 : (b[1] === 1 ? 16000 : 0); }
    function toB64(u8) { var t = ''; for (var i = 0; i < u8.length; i++) t += String.fromCharCode(u8[i]); return btoa(t); }
    function chunkBytes(ch) {
        try {
            if (typeof ch === 'string') { var bin = atob(ch), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
            if (ch instanceof ArrayBuffer) return new Uint8Array(ch);
            if (ch && ch.buffer instanceof ArrayBuffer) return new Uint8Array(ch.buffer, ch.byteOffset || 0, ch.byteLength);
            if (Array.isArray(ch)) return Uint8Array.from(ch);
        } catch (e) { /* пошкоджений кадр */ }
        return null;
    }
    function mmss(sec) { sec = Math.max(0, sec | 0); return two(Math.floor(sec / 60)) + ':' + two(sec % 60); }

    // ---- журнал дзвінків (у браузері, як на пристрої в застосунку)
    var CALLS_PREFIX = 'kishka.web.calls.';
    function loadCalls() { callLog = []; try { callLog = JSON.parse(localStorage.getItem(CALLS_PREFIX + me.email) || '[]') || []; } catch (e) { callLog = []; } }
    function saveCalls() { try { localStorage.setItem(CALLS_PREFIX + me.email, JSON.stringify(callLog.slice(0, 200))); } catch (e) { /* ignore */ } }
    function addCallRecord(r) { callLog.unshift(r); saveCalls(); }
    function isBadCall(r) { return r.dir === 'in' ? r.status === 'missed' : (r.status === 'declined' || r.status === 'unavailable' || r.status === 'busy' || r.status === 'no_answer'); }
    function callStatusText(r) {
        var map = { ended: 'stEnded', missed: 'stMissed', declined: 'stDeclined', cancelled: 'stCancelled', unavailable: 'stUnavailable', busy: 'stBusy', no_answer: 'stNoAnswer' };
        var t = T(r.dir === 'out' ? 'dirOut' : 'dirIn') + ' \u00b7 ' + T(map[r.status] || 'stEnded');
        if (r.status === 'ended' && r.durationSec > 0) t += ' \u00b7 ' + mmss(r.durationSec);
        return t;
    }
    function buildCallsTab() {
        var pane = el('div', 'pane full'), top = el('div', 'topbar'); top.appendChild(txt('h2', null, T('callHistory')));
        var del = el('button', 'iconbtn', IC.trash); del.title = T('clear'); top.appendChild(del); pane.appendChild(top);
        var list = el('div', 'list'); pane.appendChild(list); ui.main.appendChild(pane);
        function render() {
            clear(list); del.disabled = !callLog.length;
            if (!callLog.length) { list.appendChild(txt('div', 'empty', T('callsEmpty'))); return; }
            callLog.forEach(function (r) {
                var bad = isBadCall(r), row = el('div', 'row'), av = el('img', 'av md'); av.src = r.avatar || ICONS.kishka; av.alt = ''; av.onerror = function () { av.src = ICONS.kishka; };
                var mid = el('div', 'mid'); mid.appendChild(txt('div', 'nm' + (bad ? ' bad' : ''), r.name));
                var sb = el('div', 'sb'), ic = el('span', null, r.status === 'missed' ? IC.missed : (r.dir === 'out' ? IC.made : IC.received)); ic.style.color = bad ? '#D93025' : '#2E9E5B'; ic.style.display = 'flex';
                sb.appendChild(ic); sb.appendChild(txt('span', null, callStatusText(r))); mid.appendChild(sb);
                var meta = el('div', 'meta'); meta.appendChild(txt('div', null, listTime(r.startedAt)));
                var cb = el('button', 'iconbtn', IC.call); cb.title = T('callBtn'); cb.addEventListener('click', function (e) { if (e.stopPropagation) e.stopPropagation(); startCall(r.peer); });
                row.appendChild(av); row.appendChild(mid); row.appendChild(meta); row.appendChild(cb);
                row.addEventListener('click', function () { startCall(r.peer); });
                list.appendChild(row);
            });
        }
        del.addEventListener('click', function () { if (!callLog.length) return; confirmDlg(T('clearConfirm'), function () { callLog = []; saveCalls(); render(); if (openPeer) renderMessages(false); }, true); });
        ui.refreshCalls = render; render();
    }

    // ---- звук: мікрофон -> 16 кГц -> кадри по 40 мс -> ADPCM -> сервер; кадри від співрозмовника -> PCM -> динамік із невеликою чергою проти «ривків» мережі
    var call = null, eng = null, ringCtx = null, ringTimer = null, callTick = null, ringTimeout = null;
    function prepareMic() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('nomic'));
        return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    }
    function stopStream(st) { try { st.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* ignore */ } }
    function startAudio(c) {
        stopAudio();
        var A = window.AudioContext || window.webkitAudioContext; if (!A || !c.stream) return;
        var ctx = new A(); try { if (ctx.resume) ctx.resume(); } catch (e) { /* ignore */ }
        var e = { ctx: ctx, closed: false, muted: false, seq: 0, enc: { predictor: 0, index: 0 }, next: 0, carry: new Float32Array(0), pos: 0, pcm: [], peer: c.peer };
        try {
            e.src = ctx.createMediaStreamSource(c.stream);
            e.proc = ctx.createScriptProcessor(2048, 1, 1);
            e.proc.onaudioprocess = function (ev) { if (!e.closed && !e.muted) pushMic(e, ev.inputBuffer.getChannelData(0)); };
            e.src.connect(e.proc); e.proc.connect(ctx.destination);       // вихід процесора мовчить: без підключення Chrome не викликає onaudioprocess
        } catch (err) { dbg(err); }
        eng = e;
    }
    function stopAudio() {
        var e = eng; eng = null; if (!e) return; e.closed = true;
        try { if (e.proc) { e.proc.onaudioprocess = null; e.proc.disconnect(); } if (e.src) e.src.disconnect(); if (e.ctx && e.ctx.close) e.ctx.close(); } catch (err) { /* ignore */ }
    }
    // Перетворення частоти мікрофона (зазвичай 48 кГц) на 16 кГц усередненням (проста фільтрація від «дзвону»)
    function pushMic(e, inp) {
        var ratio = e.ctx.sampleRate / VRATE, buf = new Float32Array(e.carry.length + inp.length);
        buf.set(e.carry, 0); buf.set(inp, e.carry.length);
        var pos = e.pos;
        while (pos + ratio <= buf.length) {
            var i0 = Math.floor(pos), i1 = Math.max(i0 + 1, Math.floor(pos + ratio)), sum = 0;
            for (var i = i0; i < i1; i++) sum += buf[i];
            var v = Math.round((sum / (i1 - i0)) * 32767); e.pcm.push(v > 32767 ? 32767 : (v < -32768 ? -32768 : v));
            pos += ratio;
            if (e.pcm.length >= VFRAME) { sendVoice(e, e.pcm.splice(0, VFRAME)); }
        }
        var keep = Math.floor(pos); e.carry = buf.subarray(keep); e.pos = pos - keep;
    }
    function sendVoice(e, pcm) {
        if (!socket || !socket.connected) return;
        var pk = encodePacket(1, e.seq & 0xFFFF, pcm, pcm.length, e.enc); e.seq++;
        var payload = { targetEmail: e.peer, chunk: toB64(pk) };
        if (socket.volatile) socket.volatile.emit('voice_chunk', payload); else socket.emit('voice_chunk', payload);
    }
    function onVoiceChunk(chunk) {
        var e = eng; if (!e || e.closed || !call || call.state !== 'active') return;
        var bytes = chunkBytes(chunk), rate = packetRate(bytes); if (!rate) return;
        var pcm = decodePacket(bytes); if (!pcm) return;
        var f = new Float32Array(pcm.length); for (var i = 0; i < pcm.length; i++) f[i] = pcm[i] / 32768;
        try {
            var ab = e.ctx.createBuffer(1, f.length, rate); ab.getChannelData(0).set(f);
            var src = e.ctx.createBufferSource(); src.buffer = ab; src.connect(e.ctx.destination);
            var t = e.ctx.currentTime;
            if (e.next < t + 0.02) e.next = t + 0.12;         // запас звуку проти «ривків» мережі
            else if (e.next - t > 0.9) return;                 // мережа «зависла» й вдарила залпом: старе відкидаємо, щоб не відставати
            src.start(e.next); e.next += ab.duration;
        } catch (err) { dbg(err); }
    }
    function ringStart(incoming) {
        ringStop(); var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        try { ringCtx = new A(); } catch (e) { return; }
        var beep = function () {
            if (!ringCtx) return; try {
                if (ringCtx.state === 'suspended' && ringCtx.resume) ringCtx.resume();
                var o = ringCtx.createOscillator(), g = ringCtx.createGain(); o.frequency.value = incoming ? 523 : 425; g.gain.value = 0.07; o.connect(g); g.connect(ringCtx.destination); o.start(); o.stop(ringCtx.currentTime + (incoming ? 0.7 : 1));
            } catch (e) { /* ignore */ }
        };
        beep(); ringTimer = setInterval(beep, incoming ? 1800 : 4000);
    }
    function ringStop() { clearInterval(ringTimer); ringTimer = null; if (ringCtx) { try { if (ringCtx.close) ringCtx.close(); } catch (e) { /* ignore */ } ringCtx = null; } }

    // ---- логіка дзвінка
    function startCall(email) {
        if (call) return;
        if (!socket || !socket.connected) { toast(T('netErr')); return; }
        var c = contacts.filter(function (z) { return z.email === email; })[0] || { email: email, name: email.split('@')[0] };
        prepareMic().then(function (stream) {
            if (call) { stopStream(stream); return; }
            call = { peer: email, name: c.name, avatar: avatarOf(c), dir: 'out', state: 'calling', startedAt: now(), stream: stream, muted: false };
            ringStart(false); renderCall();
            socket.emit('start_call', { callerEmail: me.email, receiverEmail: email });
            ringTimeout = setTimeout(function () { if (call && call.state === 'calling') finishCall('no_answer', true, 'stNoAnswer'); }, 65000);
        }).catch(function () { toast(T('micDenied')); });
    }
    function onIncoming(d) {
        if (call) return;
        var peer = cleanEmail(d.callerEmail); if (!peer) return;
        var c = contacts.filter(function (z) { return z.email === peer; })[0];
        call = { peer: peer, name: d.callerName || (c && c.name) || peer.split('@')[0], avatar: d.callerAvatar ? absUrl(d.callerAvatar) : (c ? avatarOf(c) : ICONS.kishka), dir: 'in', state: 'incoming', startedAt: now(), muted: false };
        ringStart(true); renderCall();
        ringTimeout = setTimeout(function () { if (call && call.state === 'incoming') finishCall('missed', false); }, 65000);
        try { if (document.hidden && window.Notification && window.Notification.permission === 'granted') new window.Notification(call.name, { body: T('incomingCall') }); } catch (e) { /* ignore */ }
    }
    function acceptCall() {
        var c = call; if (!c || c.state !== 'incoming') return;
        prepareMic().then(function (stream) {
            if (call !== c) { stopStream(stream); return; }
            c.stream = stream; emit('answer_call', { callerEmail: c.peer, receiverEmail: me.email }); activateCall();
        }).catch(function () { toast(T('micDenied')); declineCall(); });
    }
    function declineCall() {
        var c = call; if (!c) return;
        emit('reject_call', { callerEmail: c.peer, receiverEmail: me.email }); finishCall('declined', false);
    }
    function activateCall() {
        if (!call) return; call.state = 'active'; call.answeredAt = now(); ringStop(); clearTimeout(ringTimeout);
        startAudio(call); clearInterval(callTick); callTick = setInterval(updateCallStatus, 1000); renderCall();
    }
    function hangUp() {
        var c = call; if (!c) return;
        if (c.state === 'incoming') { declineCall(); return; }
        finishCall(c.answeredAt ? 'ended' : 'cancelled', true);
    }
    function finishCall(status, sendEnd, toastKey) {
        var c = call; if (!c) return; call = null;
        if (sendEnd) emit('end_call', { callerEmail: c.dir === 'out' ? me.email : c.peer, receiverEmail: c.dir === 'out' ? c.peer : me.email });
        var dur = c.answeredAt ? Math.round((now() - c.answeredAt) / 1000) : 0;
        addCallRecord({ id: uid8(), peer: c.peer, name: c.name, avatar: c.avatar, dir: c.dir, status: status, startedAt: c.startedAt, durationSec: dur });
        ringStop(); clearTimeout(ringTimeout); clearInterval(callTick); stopAudio(); if (c.stream) stopStream(c.stream);
        renderCall(); refreshLists(); if (openPeer) renderMessages(false); if (toastKey) toast(T(toastKey));
    }
    function onRemoteEnded(d) {
        if (!call) return;
        if (call.answeredAt) finishCall('ended', false, 'callEnded');
        else if (call.dir === 'out') finishCall(d.reason === 'no_answer' ? 'no_answer' : 'cancelled', false, d.reason === 'no_answer' ? 'stNoAnswer' : null);
        else finishCall('missed', false);
    }
    function bindCallEvents() {
        var e = me.email;
        socket.on('incoming_call_' + e, function (d) { onIncoming(d || {}); });
        socket.on('call_answered_' + e, function () { if (call && call.dir === 'out' && call.state === 'calling') activateCall(); });
        socket.on('call_rejected_' + e, function () { if (call && call.dir === 'out') finishCall('declined', false, 'callDeclinedByPeer'); });
        socket.on('call_ended_' + e, function (d) { onRemoteEnded(d || {}); });
        socket.on('call_busy_' + e, function () { if (call && call.dir === 'out' && call.state === 'calling') finishCall('busy', false, 'callBusy'); });
        socket.on('call_unavailable_' + e, function () { if (call && call.dir === 'out') finishCall('unavailable', false, 'callOffline'); });
        socket.on('voice_chunk_' + e, onVoiceChunk);
    }
    function updateCallStatus() {
        if (!ui.callSt || !call) return;
        ui.callSt.textContent = call.state === 'active' ? mmss((now() - call.answeredAt) / 1000) : (call.state === 'incoming' ? T('incomingCall') : T('calling'));
    }
    // Екран дзвінка: фіолетовий градієнт, аватарка, ім'я, статус / таймер, кнопки
    function renderCall() {
        if (!call) { if (ui.callscr && ui.callscr.parentNode) ui.callscr.parentNode.removeChild(ui.callscr); ui.callscr = null; ui.callSt = null; return; }
        if (!ui.callscr) { ui.callscr = el('div', 'callscr'); document.body.appendChild(ui.callscr); }
        var box = ui.callscr, c = call; clear(box);
        var who = el('div', 'who'), av = el('img', 'av xl'); av.src = c.avatar; av.alt = ''; av.onerror = function () { av.src = ICONS.kishka; };
        who.appendChild(av); who.appendChild(txt('div', 'nm', c.name)); ui.callSt = txt('div', 'st', ''); who.appendChild(ui.callSt); box.appendChild(who);
        var btns = el('div', 'btns');
        function cb(cls, icon, title, fn) { var b = el('button', 'cbtn ' + cls, icon); b.title = title; b.addEventListener('click', fn); btns.appendChild(b); return b; }
        if (c.state === 'incoming') { cb('decline', IC.call, T('decline'), declineCall); cb('accept pulse', IC.call, T('accept'), acceptCall); }
        else {
            var mb = cb(c.muted ? 'on' : '', c.muted ? IC.micoff : IC.mic, c.muted ? T('unmute') : T('mute'), function () {
                c.muted = !c.muted; if (eng) eng.muted = c.muted; mb.classList.toggle('on', c.muted); mb.innerHTML = c.muted ? IC.micoff : IC.mic; mb.title = c.muted ? T('unmute') : T('mute');
            });
            cb('end', IC.call, T('endCall'), hangUp);
        }
        box.appendChild(btns); updateCallStatus();
    }

    // ------------------------------------------------------------------ посилання на профіль: ?u=<ID> (з сторінки .../ID/<ID> кнопка «Відкрити у веб-версії»)
    function handleDeepLink() {
        var m = /[?&]u=(\d{1,12})(?:&|$)/.exec(location.search); if (!m) return;
        var uidv = Number(m[1]); try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
        emit('get_user_by_uid', { uid: uidv, myEmail: me.email }, function (r) {
            if (!r || !r.success) { notice(T('notFound')); return; }
            var body = el('div'); body.style.textAlign = 'center';
            var av = el('img', 'av lg'); av.src = r.avatarUrl ? absUrl(r.avatarUrl) : ICONS.kishka; av.alt = ''; body.appendChild(av);
            var nmEl = txt('h3', null, r.name || ('ID ' + r.uid)); body.appendChild(nmEl); body.appendChild(txt('p', null, 'ID: ' + r.uid));
            var btns;
            if (r.isMe) btns = [{ label: T('close') }];
            else if (r.isContact && r.email) btns = [{ label: T('close') }, { label: T('write'), cls: '', fn: function () { openChat(cleanEmail(r.email)); } }];
            else btns = [{ label: T('close') }, { label: T('addToContacts'), cls: '', fn: function () {
                emit('add_contact_by_uid', { myEmail: me.email, uid: r.uid }, function (x) { if (x && x.success) { loadContacts(); toast(T('add')); } else notice(T('netErr')); });
            } }];
            dialog(T('userCard'), body, btns);
        });
    }

    // ------------------------------------------------------------------ запуск
    document.addEventListener('visibilitychange', function () {
        if (socket && socket.connected && me) { socket.emit('presence_state', { email: me.email, active: !document.hidden }); if (!document.hidden) markSeen(); }
    });
    window.addEventListener('beforeunload', function () {
        try {
            if (call && socket && me) { if (call.state === 'incoming') emit('reject_call', { callerEmail: call.peer, receiverEmail: me.email }); else emit('end_call', { callerEmail: call.dir === 'out' ? me.email : call.peer, receiverEmail: call.dir === 'out' ? call.peer : me.email }); }
            if (socket && me) socket.emit('presence_state', { email: me.email, active: false });
        } catch (e) { /* ignore */ }
    });
    setInterval(function () { if (me) refreshLists(); }, 30000);       // «3 хв» -> «4 хв» без перезавантаження

    document.documentElement.lang = lang;
    if (initFirebase()) {
        var first = true;
        try { auth.getRedirectResult().then(function (r) { if (r && r.user && first) { first = false; startSession(r.user, null); } }).catch(function () { /* помилку покаже наступна спроба входу */ }); } catch (e) { /* ignore */ }
        auth.onAuthStateChanged(function (u) {
            if (!first) return; first = false;
            if (u && u.email) startSession(u, null); else buildAuth();
        });
        setTimeout(function () { if (first) { first = false; buildAuth(); } }, 4000);     // якщо Firebase не відповів
    } else buildAuth();

    // Для діагностики з консолі браузера
    window.KishkaWebMessenger = { state: function () { return { me: me, online: online, contacts: contacts.length, tab: tab, openPeer: openPeer, lang: lang, call: call ? call.state : null }; },
        codec: { encodePacket: encodePacket, decodePacket: decodePacket, packetRate: packetRate, toB64: toB64, chunkBytes: chunkBytes } };
})();
