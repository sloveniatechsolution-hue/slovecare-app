package com.slovecare

import android.app.Activity
import android.graphics.Color
import android.os.Build
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

/**
 * App ka IN-APP theme Android system bars tak sync karta hai.
 *
 * Kyun zaroori hai:
 * `AppTheme` XML theme `Theme.AppCompat.DayNight` hai — matlab native system
 * bars PHONE ke dark-mode setting follow karte hain, app ke in-app theme ko
 * nahi. Edge-to-edge ke saath nav/status bar transparent hote hain aur unke
 * icons app ke content ke upar aate hain — to phone dark + app light hone par
 * icons invisible ho jaate hain (ya phone light + app dark par vice-versa).
 *
 * Ye module un flags ko app ke ACTUAL theme ke hisaab se set karta hai, aur
 * API 29+ ka navigation-bar contrast scrim hata deta hai (wahi translucent
 * "black strip" jo Light Mode me bhi dikhta tha).
 */
class AppThemeModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  /**
   * @param isDark true = dark theme (light icons), false = light theme (dark icons)
   */
  @ReactMethod
  fun setAppTheme(isDark: Boolean, promise: Promise) {
    UiThreadUtil.runOnUiThread {
      // RN 0.80+ `ReactContextBaseJavaModule.getCurrentActivity()` deprecated
      // ho chuka hai — `reactApplicationContext.currentActivity` use karo.
      val activity: Activity? = reactApplicationContext.currentActivity
      if (activity == null) {
        promise.reject("E_NO_ACTIVITY", "Current activity is not attached.")
        return@runOnUiThread
      }
      applyTo(activity, isDark)
      promise.resolve(true)
    }
  }

  companion object {
    const val NAME = "AppTheme"

    /** Activity window ke system-bar appearance ko app theme ke hisaab se set karta hai. */
    fun applyTo(activity: Activity, isDark: Boolean) {
      val window = activity.window
      val decor = window.decorView

      decor.setBackgroundColor(if (isDark) Color.parseColor("#070C14") else Color.WHITE)

      val controller = WindowCompat.getInsetsController(window, decor)
      controller.isAppearanceLightStatusBars = !isDark
      controller.isAppearanceLightNavigationBars = !isDark
      controller.show(WindowInsetsCompat.Type.statusBars())

      // API 29+: disable system contrast scrims so status bar stays pure white/dark.
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        window.isStatusBarContrastEnforced = false
        window.isNavigationBarContrastEnforced = false
      }
    }
  }
}
