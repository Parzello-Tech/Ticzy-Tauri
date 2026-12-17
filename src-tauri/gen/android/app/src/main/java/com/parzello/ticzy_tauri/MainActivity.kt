package com.parzello.ticzy_tauri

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
