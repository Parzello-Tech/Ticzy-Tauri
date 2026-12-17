package com.parzello.ticzy.finance

import android.content.ContentValues
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream

class MainActivity : TauriActivity() {
  private var webViewRef: WebView? = null

  inner class TiczyAndroidBridge {
    @JavascriptInterface
    fun shareImageBase64(base64Data: String, fileName: String, title: String): Boolean {
      return try {
        val cleanBase64 = base64Data.substringAfter(",")
        val bytes = Base64.decode(cleanBase64, Base64.DEFAULT)
        val shareDir = File(cacheDir, "share").apply { mkdirs() }
        val outFile = File(shareDir, fileName)
        FileOutputStream(outFile).use { it.write(bytes) }

        val uri = FileProvider.getUriForFile(
          this@MainActivity,
          "${packageName}.fileprovider",
          outFile
        )

        val shareIntent = Intent(Intent.ACTION_SEND).apply {
          type = "image/png"
          putExtra(Intent.EXTRA_STREAM, uri)
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        runOnUiThread {
          startActivity(Intent.createChooser(shareIntent, title))
        }
        true
      } catch (e: Exception) {
        e.printStackTrace()
        false
      }
    }

    @JavascriptInterface
    fun saveImageBase64(base64Data: String, fileName: String): Boolean {
      return try {
        val cleanBase64 = base64Data.substringAfter(",")
        val bytes = Base64.decode(cleanBase64, Base64.DEFAULT)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          val values = ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, fileName)
            put(MediaStore.Images.Media.MIME_TYPE, "image/png")
            put(MediaStore.Images.Media.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/Ticzy")
            put(MediaStore.Images.Media.IS_PENDING, 1)
          }
          val uri = contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
            ?: return false
          contentResolver.openOutputStream(uri)?.use { it.write(bytes) } ?: return false
          values.clear()
          values.put(MediaStore.Images.Media.IS_PENDING, 0)
          contentResolver.update(uri, values, null, null)
          true
        } else {
          val picturesDir = File(
            Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES),
            "Ticzy"
          ).apply { mkdirs() }
          val outFile = File(picturesDir, fileName)
          FileOutputStream(outFile).use { it.write(bytes) }
          true
        }
      } catch (e: Exception) {
        e.printStackTrace()
        false
      }
    }

    @JavascriptInterface
    fun signInWithGoogle(webClientId: String, hashedNonce: String) {
      val webView = webViewRef ?: return
      if (webClientId.isBlank()) {
        val payload = JSONObject().apply {
          put("code", "missing_client_id")
          put("error", "Google Web Client ID belum dikonfigurasi.")
        }.toString()
        runOnUiThread {
          webView.evaluateJavascript("window.__ticzyGoogleSignInCallback && window.__ticzyGoogleSignInCallback($payload);", null)
        }
        return
      }

      CoroutineScope(Dispatchers.Main).launch {
        try {
          val credentialManager = CredentialManager.create(this@MainActivity)
          val googleIdOption = GetGoogleIdOption.Builder()
            .setFilterByAuthorizedAccounts(false)
            .setServerClientId(webClientId)
            .setAutoSelectEnabled(false)
            .apply {
              if (hashedNonce.isNotBlank()) {
                setNonce(hashedNonce)
              }
            }
            .build()

          val request = GetCredentialRequest.Builder()
            .addCredentialOption(googleIdOption)
            .build()

          val result = credentialManager.getCredential(
            request = request,
            context = this@MainActivity
          )

          val credential = result.credential
          if (credential is CustomCredential &&
            credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
          ) {
            val googleCred = GoogleIdTokenCredential.createFrom(credential.data)
            val payload = JSONObject().apply {
              put("idToken", googleCred.idToken)
            }.toString()
            webView.evaluateJavascript(
              "window.__ticzyGoogleSignInCallback && window.__ticzyGoogleSignInCallback($payload);",
              null
            )
          } else {
            val payload = JSONObject().apply {
              put("code", "unexpected_credential")
              put("error", "Tipe kredensial Google tidak dikenali.")
            }.toString()
            webView.evaluateJavascript(
              "window.__ticzyGoogleSignInCallback && window.__ticzyGoogleSignInCallback($payload);",
              null
            )
          }
        } catch (_: GetCredentialCancellationException) {
          val payload = JSONObject().apply {
            put("code", "cancelled")
            put("error", "Login Google dibatalkan.")
          }.toString()
          webView.evaluateJavascript(
            "window.__ticzyGoogleSignInCallback && window.__ticzyGoogleSignInCallback($payload);",
            null
          )
        } catch (e: NoCredentialException) {
          val payload = JSONObject().apply {
            put("code", "no_credential")
            put("error", e.message ?: "Tidak ada akun Google yang tersedia di perangkat.")
          }.toString()
          webView.evaluateJavascript(
            "window.__ticzyGoogleSignInCallback && window.__ticzyGoogleSignInCallback($payload);",
            null
          )
        } catch (e: GetCredentialException) {
          val payload = JSONObject().apply {
            put("code", "credential_error")
            put("error", e.message ?: "Gagal mengambil akun Google dari perangkat.")
          }.toString()
          webView.evaluateJavascript(
            "window.__ticzyGoogleSignInCallback && window.__ticzyGoogleSignInCallback($payload);",
            null
          )
        } catch (e: Exception) {
          val payload = JSONObject().apply {
            put("code", "unknown")
            put("error", e.message ?: "Gagal login Google.")
          }.toString()
          webView.evaluateJavascript(
            "window.__ticzyGoogleSignInCallback && window.__ticzyGoogleSignInCallback($payload);",
            null
          )
        }
      }
    }
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    webViewRef = webView
    webView.addJavascriptInterface(TiczyAndroidBridge(), "TiczyAndroid")
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)

    val rootView = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(rootView) { view, insets ->
      val bars = insets.getInsets(
        WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime()
      )
      view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      insets
    }

    val backCallback = object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() {
        val webView = webViewRef
        if (webView == null) {
          isEnabled = false
          onBackPressedDispatcher.onBackPressed()
          isEnabled = true
          return
        }

        webView.evaluateJavascript(
          "(function(){ return typeof window.__ticzyHandleBack === 'function' ? window.__ticzyHandleBack() : false; })()"
        ) { result ->
          if (result != "true") {
            isEnabled = false
            onBackPressedDispatcher.onBackPressed()
            isEnabled = true
          }
        }
      }
    }
    onBackPressedDispatcher.addCallback(this, backCallback)
  }
}
