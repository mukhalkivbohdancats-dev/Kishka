package com.kishka.messenger

import android.content.Context
import android.util.Log
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * Значки вбудованих «користувачів» Kishka — Kishka, KishkaBlox, ChatGPT, Gemini (та картинка гри Realistic cars).
 *
 * Усі п'ять лежать у папці Assets репозиторію. Щоб вони завжди були «в даних користувача» (на пристрої, а не лише в мережевому кеші),
 * застосунок при запуску ОДИН раз завантажує їх у приватну папку filesDir/icons і далі показує звідти (навіть без інтернету).
 * Адреси в одному місці: якщо картинку замінили в репозиторії — достатньо змінити її тут і в Chatgptsettings.kt / GeminiTab.kt / Kishkabloxtab.kt.
 */
object SystemIcons {
    private const val RAW = "https://raw.githubusercontent.com/mukhalkivbohdancats-dev/Kishka/main/"

    /** Ключ -> адреса картинки в репозиторії. */
    val urls: Map<String, String> = linkedMapOf(
        "kishka" to RAW + "app/src/main/res/drawable/ic_launcher.png",
        "kishkablox" to RAW + "Assets/Kishkablox.png",
        "chatgpt" to RAW + "Assets/ChatGPT_logo.png",
        "gemini" to RAW + "Assets/Logo.png",
        "realistic_cars" to RAW + "Assets/Realistic_cars.jpg"
    )

    private fun dir(context: Context): File = File(context.filesDir, "icons").apply { mkdirs() }

    /** Файл значка на пристрої, якщо він уже завантажений; інакше null (тоді показується адреса з мережі). */
    fun localFile(context: Context, key: String): File? {
        val f = File(dir(context), key + ".img")
        return if (f.isFile && f.length() > 64) f else null
    }

    /** Що віддавати в AsyncImage: локальний файл (якщо є) або мережеву адресу. */
    fun model(context: Context, key: String): Any? = localFile(context, key) ?: urls[key]

    @Volatile private var started = false

    /** Завантажує відсутні значки у фоні (один раз за запуск). Помилки мережі нічого не ламають: спроба повториться при наступному запуску. */
    fun preload(context: Context) {
        if (started) return
        started = true
        val app = context.applicationContext
        Thread {
            for ((key, url) in urls) {
                try {
                    val target = File(dir(app), key + ".img")
                    if (target.isFile && target.length() > 64) continue
                    val conn = URL(url).openConnection() as HttpURLConnection
                    conn.connectTimeout = 10000
                    conn.readTimeout = 15000
                    conn.instanceFollowRedirects = true
                    if (conn.responseCode != 200) { conn.disconnect(); continue }
                    val tmp = File(dir(app), key + ".tmp")
                    conn.inputStream.use { input -> tmp.outputStream().use { out -> input.copyTo(out) } }
                    conn.disconnect()
                    if (tmp.length() > 64) tmp.renameTo(target) else tmp.delete()
                } catch (e: Exception) {
                    Log.w("SystemIcons", "не вдалося завантажити значок " + key + ": " + e.message)
                }
            }
        }.apply { isDaemon = true; name = "system-icons" }.start()
    }
}
