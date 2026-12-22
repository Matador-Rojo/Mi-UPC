// Android pinta el primer instante, antes de que cargue la app. Aquí se le quita el ícono con borde y se le da
// el color del tema elegido en Perfil (`fondo` en src/diseno/tema.ts), para que la animación de entrada siga sin cortes.
const fs = require('fs');
const path = require('path');
const { withDangerousMod, withMainActivity, withMainApplication } = require('expo/config-plugins');

const DRAWABLE_TRANSPARENTE = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <solid android:color="@android:color/transparent" />
  <size android:width="1dp" android:height="1dp" />
</shape>
`;

// Cada tema con su fondo y si los íconos de la barra de estado van oscuros. «Sistema» sigue al teléfono.
const TEMAS = {
	Claro: ['@color/arranque_claro', true],
	Rojo: ['@color/arranque_rojo', false],
	Oscuro: ['@color/arranque_oscuro', false],
	Negro: ['@color/arranque_negro', false],
	Sistema: ['@color/arranque_sistema', '@bool/arranque_claro'],
};
const items = ([fondo, claro]) => `
    <item name="android:windowBackground">${fondo}</item>
    <item name="android:windowLightStatusBar">${claro}</item>
    <item name="android:windowSplashScreenBackground" tools:targetApi="s">${fondo}</item>
    <item name="android:windowSplashScreenAnimatedIcon" tools:targetApi="s">@drawable/splash_transparent</item>
    <item name="android:windowSplashScreenAnimationDuration" tools:targetApi="s">0</item>`;

const ESTILOS = `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools">
  <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
    <item name="android:editTextBackground">@android:color/transparent</item>
    <item name="colorPrimary">@color/colorPrimary</item>
    <item name="android:statusBarColor">@android:color/transparent</item>
    <item name="android:navigationBarColor">@android:color/transparent</item>
  </style>
  <style name="Theme.App.SplashScreen" parent="AppTheme.Claro" />
${Object.entries(TEMAS)
	.map(
		([nombre, tema]) =>
			`  <style name="AppTheme.${nombre}">${items(tema)}
  </style>`
	)
	.join('\n')}
</resources>
`;

const colores = (sistema, claro) => `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <color name="arranque_claro">#FFFFFF</color>
  <color name="arranque_rojo">#BE1030</color>
  <color name="arranque_oscuro">#0B1020</color>
  <color name="arranque_negro">#000000</color>
  <color name="arranque_sistema">${sistema}</color>
  <bool name="arranque_claro">${claro}</bool>
</resources>
`;

const codigo = (paquete) => `package ${paquete}

import android.content.Context
import android.os.Build
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

object Arranque {
  fun leer(ctx: Context): String? = ajustes(ctx).getString("tema", null)

  fun guardar(ctx: Context, tema: String) = ajustes(ctx).edit().putString("tema", tema).apply()

  fun estilo(tema: String?): Int = when (tema) {
    "rojo" -> R.style.AppTheme_Rojo
    "oscuro" -> R.style.AppTheme_Oscuro
    "negro" -> R.style.AppTheme_Negro
    "sistema" -> R.style.AppTheme_Sistema
    else -> R.style.AppTheme_Claro
  }

  private fun ajustes(ctx: Context) = ctx.getSharedPreferences("arranque", Context.MODE_PRIVATE)
}

class ArranqueModule(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName(): String = "Arranque"

  @ReactMethod
  fun tema(nombre: String) {
    Arranque.guardar(ctx, nombre)
    // Antes de Android 12, el primer instante sale siempre en claro.
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return
    val actividad = ctx.currentActivity ?: return
    actividad.runOnUiThread { actividad.splashScreen.setSplashScreenTheme(Arranque.estilo(nombre)) }
  }
}

class ArranquePackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(ArranqueModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
`;

function cambiar(texto, patron, nuevo, donde) {
	if (!patron.test(texto)) throw new Error(`plugins/splash.js: revisa ${donde}.`);
	return texto.replace(patron, nuevo);
}

module.exports = (config) => {
	const paquete = config.android?.package;
	if (!paquete) throw new Error('plugins/splash.js: falta android.package en app.json.');

	config = withDangerousMod(config, [
		'android',
		(c) => {
			const main = path.join(c.modRequest.platformProjectRoot, 'app', 'src', 'main');
			const escribir = (partes, texto) => {
				const archivo = path.join(main, ...partes);
				fs.mkdirSync(path.dirname(archivo), { recursive: true });
				fs.writeFileSync(archivo, texto, 'utf8');
			};
			escribir(['res', 'drawable', 'splash_transparent.xml'], DRAWABLE_TRANSPARENTE);
			escribir(['res', 'values', 'styles.xml'], ESTILOS);
			escribir(['res', 'values', 'miupc_splash_colors.xml'], colores('#FFFFFF', true));
			escribir(['res', 'values-night', 'miupc_splash_colors.xml'], colores('#0B1020', false));
			escribir(['java', ...paquete.split('.'), 'Arranque.kt'], codigo(paquete));
			return c;
		},
	]);
	config = withMainActivity(config, (c) => {
		if (!c.modResults.contents.includes('Arranque.estilo'))
			c.modResults.contents = cambiar(
				c.modResults.contents,
				/setTheme\(R\.style\.AppTheme\);?/,
				'setTheme(Arranque.estilo(Arranque.leer(this)))',
				'el tema de MainActivity.kt'
			);
		return c;
	});
	return withMainApplication(config, (c) => {
		if (!c.modResults.contents.includes('ArranquePackage()'))
			c.modResults.contents = cambiar(
				c.modResults.contents,
				/PackageList\(this\)\.packages\.apply\s*\{/,
				(m) => `${m}\n          add(ArranquePackage())`,
				'el registro de paquetes de MainApplication.kt'
			);
		return c;
	});
};
