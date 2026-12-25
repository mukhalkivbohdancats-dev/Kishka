// Kishka Messenger (веб-версія) — налаштування. Файл лежить у репозиторії Kishka як web/messenger-config.js. Єдине місце, яке, можливо, доведеться змінити.
window.KISHKA_MSG = {
    // Основний сервер Kishka на Render (чати, контакти, Gemini, ChatGPT). Без слеша в кінці.
    server: 'https://kishka.onrender.com',
    // Сайт KishkaBlox (вкладка KishkaBlox веде туди). Гра лежить на цьому ж сайті в папці /blox/.
    bloxSite: 'https://kishka-messenger.github.io/blox/',
    // Сайт Kishka Messenger (для посилань на профіль). Імена на GitHub не можуть містити «_», тому kishka_messenger.github.io неможливий.
    site: 'https://kishka-messenger.github.io',
    // Firebase — ЛИШЕ для реєстрації й входу (як і в застосунку). Дані проєкту kishka-1a8a4 узято з app/google-services.json.
    // Якщо вхід пише «API key not valid» / «requests from this referer are blocked»: у Firebase Console -> Project settings -> Your apps ->
    // «Add app» -> Web (</>) зареєструйте веб-застосунок і вставте сюди його apiKey та appId (інструкція — у README_ПОВНА_ІНСТРУКЦІЯ.md, крок 8).
    firebase: {
        apiKey: 'AIzaSyCLhV2fuB0ayvyIIBDPnoH_-O4SNZxRRWM',
        authDomain: 'kishka-1a8a4.firebaseapp.com',
        projectId: 'kishka-1a8a4',
        appId: ''
    },
    // Значки вбудованих «користувачів» (ті самі файли, що й у застосунку: папка Assets репозиторію Kishka)
    icons: {
        kishka: 'https://raw.githubusercontent.com/mukhalkivbohdancats-dev/Kishka/main/app/src/main/res/drawable/ic_launcher.png',
        kishkablox: 'https://raw.githubusercontent.com/mukhalkivbohdancats-dev/Kishka/main/Assets/Kishkablox.png',
        chatgpt: 'https://raw.githubusercontent.com/mukhalkivbohdancats-dev/Kishka/main/Assets/ChatGPT_logo.png',
        gemini: 'https://raw.githubusercontent.com/mukhalkivbohdancats-dev/Kishka/main/Assets/Logo.png',
        realisticCars: 'https://raw.githubusercontent.com/mukhalkivbohdancats-dev/Kishka/main/Assets/Realistic_cars.jpg',
        scp: 'https://raw.githubusercontent.com/mukhalkivbohdancats-dev/Kishka/main/Assets/SCP_logo.png'
    },
    // «Завантажити застосунок»: сторінка download.html цього сайту САМА починає завантаження найновішого APK з розділу Releases репозиторію Kishka
    // (там же є кнопка «Усі релізи» -> https://github.com/mukhalkivbohdancats-dev/Kishka/releases/latest). Папки apk/ більше немає.
    apk: 'https://kishka-messenger.github.io/download.html',
    debug: false
};
