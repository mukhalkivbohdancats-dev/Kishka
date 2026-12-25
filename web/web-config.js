// KishkaBlox — налаштування сайту. Єдине місце, яке, можливо, доведеться змінити.
window.KISHKA_WEB = {
    // Сервер гри. За замовчуванням — основний сервер Kishka (як і в застосунку, BLOX_SERVER_URL = ""): додаткового сервісу Render не треба.
    // Якщо колись запустите окремий сервіс Kishka-blox (платний план), впишіть його адресу сюди та в Bloxnet.kt. Без слеша в кінці.
    server: 'https://kishka.onrender.com',
    // Ідентифікатор гри на сервері (не змінювати).
    game: 'realistic_cars',
    // Куди повертає «Вийти з гри». На сайті Kishka Messenger — вкладка KishkaBlox месенджера (../index.html#blox), окремого сайту KishkaBlox немає.
    home: '../index.html#blox',
    // Картинка-аватар гри (береться з папки Assets репозиторію)
    avatar: 'Assets/Kishkablox.png',
    // true — писати діагностику в консоль браузера (F12)
    debug: false
};
