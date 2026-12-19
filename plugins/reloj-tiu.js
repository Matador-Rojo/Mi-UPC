const fs = require('fs');
const path = require('path');
const { withDangerousMod, withMainApplication } = require('expo/config-plugins');

const codigo = (paquete) => `package ${paquete}

import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import android.view.WindowManager
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager
import java.time.DateTimeException

class RelojTiuModule(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName(): String = "RelojTiu"

  @ReactMethod
  fun leer(arranqueAnterior: Double, promesa: Promise) {
    val arranque = try {
      Settings.Global.getInt(ctx.contentResolver, Settings.Global.BOOT_COUNT, -1)
    } catch (_: SecurityException) {
      -1
    }
    val satelite = if (arranque < 0 || arranque.toDouble() != arranqueAnterior) horaSatelital() else null
    promesa.resolve(Arguments.createMap().apply {
      putInt("arranque", arranque)
      putDouble("transcurrido", SystemClock.elapsedRealtime().toDouble())
      if (satelite == null) putNull("satelite") else putDouble("satelite", satelite.toDouble())
    })
  }

  // El TIU es un documento de identidad: mientras se ve, Android no deja capturarlo ni grabarlo.
  @ReactMethod
  fun proteger(si: Boolean) {
    val actividad = ctx.currentActivity ?: return
    actividad.runOnUiThread {
      if (si) actividad.window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
      else actividad.window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
    }
  }

  // Lee una hora que Android ya obtuvo. No solicita una lectura de ubicación.
  private fun horaSatelital(): Long? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return null
    return try {
      SystemClock.currentGnssTimeClock().millis()
    } catch (_: DateTimeException) {
      null
    } catch (_: SecurityException) {
      null
    }
  }
}

class RelojTiuPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(RelojTiuModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
`;

module.exports = (config) => {
	const paquete = config.android?.package;
	if (!paquete) throw new Error('plugins/reloj-tiu.js: falta android.package en app.json.');

	config = withDangerousMod(config, [
		'android',
		(c) => {
			const dir = path.join(
				c.modRequest.platformProjectRoot,
				'app',
				'src',
				'main',
				'java',
				...paquete.split('.')
			);
			fs.mkdirSync(dir, { recursive: true });
			fs.writeFileSync(path.join(dir, 'RelojTiuModule.kt'), codigo(paquete), 'utf8');
			return c;
		},
	]);
	return withMainApplication(config, (c) => {
		const src = c.modResults.contents;
		if (!src.includes('RelojTiuPackage()')) {
			const patron = /PackageList\(this\)\.packages\.apply\s*\{/;
			if (!patron.test(src)) {
				throw new Error(
					'plugins/reloj-tiu.js: revisa el registro de paquetes de MainApplication.kt.'
				);
			}
			c.modResults.contents = src.replace(
				patron,
				(m) => `${m}\n          add(RelojTiuPackage())`
			);
		}
		return c;
	});
};
