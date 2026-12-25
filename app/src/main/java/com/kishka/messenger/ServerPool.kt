package com.kishka.messenger

import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.os.Handler
import android.os.Looper
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * Список серверів Kishka з автоматичним переходом на ЗАПАСНИЙ, якщо основний (Render) не працює.
 *
 * Навіщо: безкоштовний Render дає 750 годин на місяць на ВСІ сервіси разом. Два сервіси, що працюють без перерви, вичерпують їх
 * приблизно за 15 днів — тоді Render вимикає їх до 1-го числа. Запасний сервер — це ТОЙ САМИЙ код (server.js, calls/, blox_server.js)
 * на іншому хостингу з ТІЄЮ САМОЮ базою Neon (DATABASE_URL), тому акаунти, чати й файли ті самі. Інструкція — у файлі «ІНСТРУКЦІЯ.md».
 *
 * Як працює:
 *  1. Список адрес береться з servers.json у репозиторії (GitHub), тому нову адресу можна додати БЕЗ нового APK. Якщо файл недоступний —
 *     лишається останній збережений список або вбудований (нижче).
 *  2. Застосунок працює з активним сервером. Поки сокет підключений — нічого не перевіряється (жодних зайвих запитів).
 *  3. Якщо зв'язок із сервером зник понад 20 с, перевіряємо /health активного сервера:
 *       - «мертвий» (Render пише «suspended», 402/403/404/410) — одразу шукаємо живий запасний;
 *       - «прокидається» (таймаут, 502/503) — чекаємо до 5 хвилин, далі так само переходимо на запасний.
 *     Перехід робиться, лише якщо запасний справді відповів (без інтернету на телефоні нічого не перемикається).
 *  4. Після переходу застосунок сам перезапускається (якщо він на екрані) — усі підключення створюються заново вже на новому сервері.
 *  5. Через 30 хвилин на запасному, при наступному запуску застосунок знову пробує основний (на 1-е число години Render оновлюються).
 */
object ServerPool {
    private const val TAG = "KishkaServers"
    private const val PREFS = "kishka_servers"

    /** Файл зі списком серверів у репозиторії. Змінюєте його на GitHub — застосунки підхоплять новий список при наступному запуску. */
    const val SERVERS_JSON_URL = "https://raw.githubusercontent.com/mukhalkivbohdancats-dev/Kishka/main/servers.json"

    // Вбудований список (на випадок, якщо servers.json недоступний). Основний — перший. Запасні додайте в servers.json (або сюди).
    private val BUILT_IN_MAIN = listOf("https://kishka.onrender.com")
    private val BUILT_IN_CALL = listOf("wss://kishka-call.onrender.com")

    /** Скільки чекаємо, поки основний сервер «прокинеться», перш ніж перейти на запасний. */
    private const val WAKE_LIMIT_MS = 5 * 60 * 1000L

    /** Скільки сокет має бути відключений, перш ніж ми почнемо перевіряти сервер. */
    private const val DOWN_GRACE_MS = 20 * 1000L

    /** Скільки тримаємось запасного сервера, перш ніж при наступному запуску знову спробувати основний. */
    private const val BACKUP_STICKY_MS = 30 * 60 * 1000L

    private enum class Health { OK, WAKING, DEAD }

    @Volatile private var appContext: Context? = null
    @Volatile private var mainList: List<String> = BUILT_IN_MAIN
    @Volatile private var callList: List<String> = BUILT_IN_CALL
    @Volatile private var activeMain: String = BUILT_IN_MAIN[0]
    @Volatile private var connected = false
    @Volatile private var downSince = 0L
    @Volatile private var switching = false
    private var started = false

    private fun prefs(ctx: Context): SharedPreferences = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    /** Викликається при створенні KishkaManager (до першого сокета). Безпечно викликати багато разів. */
    @Synchronized
    fun init(ctx: Context) {
        if (started) return
        started = true
        val app = ctx.applicationContext
        appContext = app
        val p = prefs(app)
        // Збережений раніше список (з останнього успішного завантаження servers.json)
        val savedMain = readList(p.getString("main", null), false)
        if (savedMain != null && savedMain.isNotEmpty()) mainList = savedMain
        val savedCall = readList(p.getString("call", null), true)
        if (savedCall != null && savedCall.isNotEmpty()) callList = savedCall
        // Активний сервер: збережений запасний тримаємо лише BACKUP_STICKY_MS, далі знову основний
        val saved = p.getString("active", null)
        val failedAt = p.getLong("failedAt", 0L)
        activeMain = if (saved != null && saved != mainList[0] && saved in mainList && System.currentTimeMillis() - failedAt < BACKUP_STICKY_MS) saved else mainList[0]
        Log.i(TAG, "активний сервер: " + activeMain + " (список: " + mainList.joinToString() + ")")
        val t = Thread({ loop() }, "kishka-server-pool")
        t.isDaemon = true
        t.start()
    }

    /** Базова адреса основного сервера без слеша в кінці (чати, Gemini, ChatGPT, файли, KishkaBlox). */
    fun main(): String = activeMain

    /** Усі відомі адреси основного сервера (основний + запасні). */
    fun allMain(): List<String> = mainList

    /** Адреса сервера дзвінків (wss://...); [attempt] — номер невдалої спроби поспіль: кожна наступна пробує наступну адресу зі списку. */
    fun callUrl(attempt: Int): String {
        val l = callList
        if (l.isEmpty()) return ""
        return l[((attempt % l.size) + l.size) % l.size]
    }

    /** Якщо посилання вказує на інший відомий сервер (наприклад, на мертвий Render), повертає те саме посилання на активний сервер. */
    fun rebase(url: String): String {
        val active = activeMain
        for (b in mainList) {
            if (b != active && url.startsWith(b)) return active + url.removePrefix(b)
        }
        return url
    }

    /** Повертає відносну частину посилання, якщо воно починається з будь-якого відомого сервера. */
    fun stripBase(url: String): String {
        for (b in mainList) if (url.startsWith(b)) return url.removePrefix(b)
        return url
    }

    fun reportConnected() {
        connected = true
        downSince = 0L
    }

    fun reportDisconnected() {
        connected = false
        if (downSince == 0L) downSince = System.currentTimeMillis()
    }

    // ------------------------------------------------------------------ фонова перевірка
    private fun loop() {
        try {
            fetchRemote()
        } catch (e: Exception) {
            Log.w(TAG, "servers.json: " + e.message)
        }
        while (true) {
            try {
                Thread.sleep(5000)
                checkServer()
            } catch (e: InterruptedException) {
                return
            } catch (e: Exception) {
                Log.w(TAG, "перевірка: " + e.message)
            }
        }
    }

    private fun checkServer() {
        if (connected || switching) return
        val since = downSince
        if (since == 0L) return
        val now = System.currentTimeMillis()
        if (now - since < DOWN_GRACE_MS) return
        val active = activeMain
        when (probe(active, "/health")) {
            Health.OK -> return                       // сервер живий, сокет скоро підключиться сам
            Health.DEAD -> failover(active, "сервер вимкнено або призупинено")
            Health.WAKING -> if (now - since >= WAKE_LIMIT_MS) failover(active, "сервер не запустився за 5 хвилин")
        }
    }

    private fun failover(from: String, why: String) {
        val ctx = appContext ?: return
        for (candidate in mainList) {
            if (candidate == from) continue
            if (probe(candidate, "/health") == Health.OK) {
                Log.w(TAG, "перехід " + from + " -> " + candidate + " (" + why + ")")
                switching = true
                activeMain = candidate
                prefs(ctx).edit().putString("active", candidate).putLong("failedAt", System.currentTimeMillis()).apply()
                restartApp(ctx)
                return
            }
        }
        Log.w(TAG, "потрібен запасний сервер (" + why + "), але жоден запасний не відповідає")
    }

    private fun restartApp(ctx: Context) {
        val main = Handler(Looper.getMainLooper())
        main.post {
            try {
                if (Presence.isForeground) {
                    val launch = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)
                    if (launch != null) {
                        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                        ctx.startActivity(launch)
                    }
                }
            } catch (e: Exception) {
                Log.w(TAG, "перезапуск: " + e.message)
            }
            // Фонова служба (START_STICKY) сама піднімається вже з новим сервером
            main.postDelayed({ android.os.Process.killProcess(android.os.Process.myPid()) }, 500)
        }
    }

    private fun probe(base: String, path: String): Health {
        var conn: HttpURLConnection? = null
        return try {
            val http = base.replace("wss://", "https://").replace("ws://", "http://").trimEnd('/')
            conn = URL(http + path).openConnection() as HttpURLConnection
            conn.connectTimeout = 8000
            conn.readTimeout = 8000
            conn.requestMethod = "GET"
            conn.setRequestProperty("Cache-Control", "no-cache")
            val code = conn.responseCode
            if (code in 200..299) {
                Health.OK
            } else {
                val body = try {
                    (conn.errorStream ?: conn.inputStream)?.bufferedReader()?.use { it.readText().take(400) } ?: ""
                } catch (e: Exception) {
                    ""
                }
                if (code == 402 || code == 403 || code == 404 || code == 410 || body.contains("suspend", ignoreCase = true)) Health.DEAD else Health.WAKING
            }
        } catch (e: Exception) {
            Health.WAKING
        } finally {
            try {
                conn?.disconnect()
            } catch (e: Exception) {
                // ігноруємо
            }
        }
    }

    // ------------------------------------------------------------------ servers.json
    private fun readList(raw: String?, call: Boolean): List<String>? {
        if (raw.isNullOrBlank()) return null
        return try {
            readArray(JSONArray(raw), call)
        } catch (e: Exception) {
            null
        }
    }

    private fun readArray(arr: JSONArray?, call: Boolean): List<String> {
        val out = ArrayList<String>()
        if (arr == null) return out
        val scheme = if (call) "wss://" else "https://"
        for (i in 0 until arr.length()) {
            val s = arr.optString(i, "").trim().trimEnd('/')
            if (s.startsWith(scheme) && s.length > scheme.length + 3 && !out.contains(s)) out.add(s)
            if (out.size >= 6) break
        }
        return out
    }

    private fun fetchRemote() {
        val ctx = appContext ?: return
        var conn: HttpURLConnection? = null
        try {
            conn = URL(SERVERS_JSON_URL + "?t=" + System.currentTimeMillis()).openConnection() as HttpURLConnection
            conn.connectTimeout = 5000
            conn.readTimeout = 5000
            if (conn.responseCode != 200) return
            val text = conn.inputStream.bufferedReader().use { it.readText() }
            val o = JSONObject(text)
            val m = readArray(o.optJSONArray("main"), false)
            val c = readArray(o.optJSONArray("call"), true)
            val ed = prefs(ctx).edit()
            if (m.isNotEmpty()) {
                mainList = m
                ed.putString("main", JSONArray(m).toString())
                if (activeMain !in m) {
                    // Адресу, з якою працюємо, прибрали зі списку: переходимо на першу з нового списку
                    activeMain = m[0]
                    ed.putString("active", m[0])
                    ed.apply()
                    Log.w(TAG, "servers.json: активної адреси немає в списку, перехід на " + m[0])
                    restartApp(ctx)
                    return
                }
            }
            if (c.isNotEmpty()) {
                callList = c
                ed.putString("call", JSONArray(c).toString())
            }
            ed.apply()
            Log.i(TAG, "servers.json завантажено: " + mainList.joinToString())
        } finally {
            try {
                conn?.disconnect()
            } catch (e: Exception) {
                // ігноруємо
            }
        }
    }
}
