package com.kishka.messenger

import io.socket.client.IO
import io.socket.client.Socket
import org.json.JSONObject

/**
 * Підключення до сервера KishkaBlox.
 *
 * Є два режими, перемикаються одним рядком BLOX_SERVER_URL нижче:
 *   ""                                  — KishkaBlox працює на ОСНОВНОМУ сервері Kishka (нового сервісу на Render не треба; безкоштовні години не витрачаються).
 *   "https://kishka-blox.onrender.com"  — KishkaBlox працює на окремому сервісі (blox_server.js). На безкоштовному плані Render це може вичерпати
 *                                         ліміт 750 год/міс, який спільний на всі сервіси акаунта, тому окремий сервіс має сенс лише на платному плані.
 */
object BloxNet {
    const val BLOX_SERVER_URL = ""

    /** Базова адреса сервера KishkaBlox без слеша в кінці (для /blox/manifest.json та /blox/files/...). */
    val url: String
        get() = if (BLOX_SERVER_URL.isBlank()) KishkaManager.SERVER_URL else BLOX_SERVER_URL.trim().trimEnd('/')

    private val separate: Boolean
        get() = BLOX_SERVER_URL.isNotBlank() && url != KishkaManager.SERVER_URL

    @Volatile private var instance: Socket? = null
    @Volatile private var email: String? = null

    /** Сокет KishkaBlox: окремий, якщо сервіс окремий, або основний (як раніше), якщо BLOX_SERVER_URL порожній. */
    @Synchronized
    fun socket(): Socket {
        if (!separate) return KishkaManager.getSocket()
        var s = instance
        if (s == null) {
            val options = IO.Options().apply {
                forceNew = true
                reconnection = true
                reconnectionAttempts = Int.MAX_VALUE
                reconnectionDelay = 500
                reconnectionDelayMax = 3000
                timeout = 30000            // Render Free «прокидається» до хвилини після простою: чекаємо довше
                rememberUpgrade = true
            }
            s = IO.socket(url, options)
            s.on(Socket.EVENT_CONNECT) { identify() }
            s.connect()
            instance = s
        }
        return s!!
    }

    /** Називає сокет поштою акаунта Kishka (як identify на основному сервері): так сервер знає, чий це KishkaBlox. */
    fun identifyAs(newEmail: String) {
        if (newEmail.isNotBlank()) email = newEmail
        identify()
    }

    private fun identify() {
        if (!separate) return
        val e = email ?: KishkaManager.identifiedEmail
        val s = instance
        if (e.isNullOrEmpty() || s == null || !s.connected()) return
        try {
            s.emit("identify", JSONObject().put("email", e))
        } catch (ex: Exception) {
            ex.printStackTrace()
        }
    }

    /** Вихід з акаунта Kishka: розриваємо окреме з'єднання з KishkaBlox. */
    @Synchronized
    fun disconnect() {
        try {
            instance?.disconnect()
            instance?.off()
        } catch (ex: Exception) {
            ex.printStackTrace()
        }
        instance = null
        email = null
    }
}
