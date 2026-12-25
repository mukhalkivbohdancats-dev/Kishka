package com.kishka.messenger

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.util.Log
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.credentials.CredentialManager
import androidx.credentials.CredentialManagerCallback
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetCredentialResponse
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.GoogleAuthProvider

/**
 * Реєстрація й вхід через Google (миттєво, БЕЗ листа з підтвердженням: пошту Google вже підтверджено).
 *
 * Що має бути налаштовано в Firebase (один раз, див. інструкцію):
 *  1. Authentication -> Sign-in method -> Google -> Enable;
 *  2. Project settings -> Your apps -> Android -> Add fingerprint: SHA-1 ключа, яким підписується APK;
 *  3. завантажити НОВИЙ google-services.json (він містить OAuth-клієнти) і замінити app/google-services.json.
 * Після цього плагін google-services сам створює рядок default_web_client_id. Тут він читається за ім'ям, тому збирання не ламається,
 * поки файл ще старий: у такому разі кнопка покаже підказку, що Google ще не налаштовано.
 */
object GoogleAuth {
    private const val TAG = "GoogleAuth"

    /** Web client ID із google-services.json або порожній рядок, якщо Google у Firebase ще не ввімкнено. */
    fun webClientId(context: Context): String {
        val id = context.resources.getIdentifier("default_web_client_id", "string", context.packageName)
        return if (id != 0) context.getString(id) else ""
    }

    /**
     * Відкриває вікно вибору акаунта Google й входить у Firebase.
     * done(true, нікнейм) — успіх; done(false, текст) — помилка (текст показується користувачу); done(false, null) — користувач передумав.
     * done(true, ...) викликається вже ПІСЛЯ перевірки бану адміністратором.
     */
    fun signIn(activity: Activity, lang: String, done: (Boolean, String?) -> Unit) {
        val webId = webClientId(activity)
        if (webId.isBlank()) {
            done(false, Strings.get("google_not_configured", lang))
            return
        }
        val option = GetGoogleIdOption.Builder()
            .setFilterByAuthorizedAccounts(false)       // показуємо всі акаунти Google на пристрої: підходить і для реєстрації, і для входу
            .setServerClientId(webId)
            .setAutoSelectEnabled(false)
            .build()
        val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
        val manager = CredentialManager.create(activity)
        manager.getCredentialAsync(
            activity,
            request,
            null,
            ContextCompat.getMainExecutor(activity),
            object : CredentialManagerCallback<GetCredentialResponse, GetCredentialException> {
                override fun onResult(result: GetCredentialResponse) {
                    val credential = result.credential
                    if (credential is CustomCredential && credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                        try {
                            val google = GoogleIdTokenCredential.createFrom(credential.data)
                            firebaseSignIn(google.idToken, lang, done)
                        } catch (e: Exception) {
                            Log.w(TAG, "не вдалося розібрати токен Google: " + e.message)
                            done(false, Strings.get("google_failed", lang))
                        }
                    } else {
                        done(false, Strings.get("google_failed", lang))
                    }
                }

                override fun onError(e: GetCredentialException) {
                    Log.w(TAG, "getCredential: " + e.javaClass.simpleName + ": " + e.message)
                    when (e) {
                        is GetCredentialCancellationException -> done(false, null)
                        is NoCredentialException -> done(false, Strings.get("google_no_account", lang))
                        else -> done(false, Strings.get("google_failed", lang) + " (" + e.javaClass.simpleName + ")")
                    }
                }
            }
        )
    }

    private fun firebaseSignIn(idToken: String, lang: String, onResult: (Boolean, String?) -> Unit) {
        val auth = FirebaseAuth.getInstance()
        auth.signInWithCredential(GoogleAuthProvider.getCredential(idToken, null))
            .addOnCompleteListener { task ->
                val user = auth.currentUser
                if (!task.isSuccessful || user == null) {
                    Log.w(TAG, "signInWithCredential: " + task.exception?.message)
                    onResult(false, Strings.get("google_failed", lang))
                    return@addOnCompleteListener
                }
                val email = user.email?.trim()?.lowercase().orEmpty()
                val name = user.displayName?.trim().takeUnless { it.isNullOrEmpty() } ?: email.substringBefore("@")
                // Забанений адміністратором акаунт у застосунок не пускаємо (як і при вході за паролем)
                BanCheck.check(email) { banned ->
                    if (banned == true) {
                        auth.signOut()
                        onResult(false, AdminStrings.get("banned_login", lang))
                    } else {
                        onResult(true, name)
                    }
                }
            }
    }
}

private fun Context.findActivity(): Activity? {
    var c: Context? = this
    while (c is ContextWrapper) {
        if (c is Activity) return c
        c = c.baseContext
    }
    return null
}

/**
 * Блок під вибором мови на екрані входу: кнопка «Продовжити з Google» (з логотипом Google) і під нею по центру маленьке «або».
 * Нижче йде звичайна форма реєстрації/входу — без змін.
 * onSuccess(пошта, нікнейм) — те саме, що й успішний вхід за паролем.
 */
@Composable
fun GoogleSignInBlock(
    lang: String,
    busy: Boolean,
    onBusy: (Boolean) -> Unit,
    onSuccess: (String, String) -> Unit
) {
    val context = LocalContext.current
    Column(modifier = Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
        OutlinedButton(
            onClick = {
                val activity = context.findActivity()
                if (activity == null) {
                    Notice.show(Strings.get("google_failed", lang))
                } else {
                    onBusy(true)
                    GoogleAuth.signIn(activity, lang) { ok, text ->
                        onBusy(false)
                        if (ok) {
                            val email = FirebaseAuth.getInstance().currentUser?.email?.trim()?.lowercase().orEmpty()
                            onSuccess(email, text ?: "")
                        } else if (text != null) {
                            Notice.show(text)
                        }
                    }
                }
            },
            enabled = !busy,
            modifier = Modifier.fillMaxWidth().height(50.dp),
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, Color(0xFFDADCE0)),
            colors = ButtonDefaults.outlinedButtonColors(containerColor = Color.White, contentColor = Color(0xFF1F1F1F))
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
                Image(painter = painterResource(R.drawable.ic_google_g), contentDescription = null, modifier = Modifier.size(22.dp))
                Spacer(modifier = Modifier.width(10.dp))
                Text(Strings.get("google_btn", lang), fontSize = 16.sp, fontWeight = FontWeight.SemiBold, maxLines = 1)
            }
        }
        Spacer(modifier = Modifier.height(10.dp))
        Text(Strings.get("or_divider", lang), fontSize = 12.sp, color = Color(0xFF9A9AA8))
    }
}
