// Permite cambiar el ícono de Mi UPC desde Perfil -> Ajustes en Android usando <activity-alias>.
// Genera los recursos adaptativos para las 3 variantes alternativas (oscuro, navidad_claro, navidad_oscuro)
// y registra el módulo nativo IconosApp en Kotlin.
const fs = require('fs');
const path = require('path');
const {
	withAndroidManifest,
	withDangerousMod,
	withMainApplication,
} = require('expo/config-plugins');

const ALIASES = [
	{
		id: 'claro',
		alias: '.IconoClaro',
		porDefecto: true,
		icon: '@mipmap/ic_launcher',
		roundIcon: '@mipmap/ic_launcher_round',
	},
	{
		id: 'oscuro',
		alias: '.IconoOscuro',
		archivo: 'oscuro',
		recurso: 'oscuro',
		porDefecto: false,
		icon: '@mipmap/ic_launcher_oscuro',
		roundIcon: '@mipmap/ic_launcher_oscuro_round',
	},
	{
		id: 'navidad_claro',
		alias: '.IconoNavidadClaro',
		archivo: 'navidad-claro',
		recurso: 'navidad_claro',
		porDefecto: false,
		icon: '@mipmap/ic_launcher_navidad_claro',
		roundIcon: '@mipmap/ic_launcher_navidad_claro_round',
	},
	{
		id: 'navidad_oscuro',
		alias: '.IconoNavidadOscuro',
		archivo: 'navidad-oscuro',
		recurso: 'navidad_oscuro',
		porDefecto: false,
		icon: '@mipmap/ic_launcher_navidad_oscuro',
		roundIcon: '@mipmap/ic_launcher_navidad_oscuro_round',
	},
];

const xmlAdaptativo = (recurso) => `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@drawable/ic_launcher_${recurso}_background" />
  <foreground android:drawable="@drawable/ic_launcher_${recurso}_foreground" />
  <monochrome android:drawable="@mipmap/ic_launcher_monochrome" />
</adaptive-icon>
`;

const codigoModulo = (paquete) => `package ${paquete}

import android.content.ComponentName
import android.content.pm.PackageManager
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class IconosModule(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  companion object {
    private val ALIASES = linkedMapOf(
      "claro" to ".IconoClaro",
      "oscuro" to ".IconoOscuro",
      "navidad_claro" to ".IconoNavidadClaro",
      "navidad_oscuro" to ".IconoNavidadOscuro"
    )
  }

  override fun getName(): String = "IconosApp"

  @ReactMethod
  fun obtenerIcono(promise: Promise) {
    try {
      val pm = ctx.packageManager
      val pkg = ctx.packageName
      for ((id, alias) in ALIASES) {
        val state = pm.getComponentEnabledSetting(ComponentName(pkg, "$pkg$alias"))
        if (state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) {
          promise.resolve(id)
          return
        }
      }
      promise.resolve("claro")
    } catch (e: Exception) {
      promise.reject("ICONO_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun cambiarIcono(id: String, promise: Promise) {
    if (!ALIASES.containsKey(id)) {
      promise.reject("ICONO_INVALIDO", "Ícono desconocido: $id")
      return
    }
    try {
      val pm = ctx.packageManager
      val pkg = ctx.packageName
      val objetivo = ALIASES[id]!!

      // Activa primero el alias nuevo y luego desactiva los demás para que el launcher nunca pierda el acceso directo.
      pm.setComponentEnabledSetting(
        ComponentName(pkg, "$pkg$objetivo"),
        PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
        PackageManager.DONT_KILL_APP
      )
      for ((otroId, otroAlias) in ALIASES) {
        if (otroId == id) continue
        pm.setComponentEnabledSetting(
          ComponentName(pkg, "$pkg$otroAlias"),
          PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
          PackageManager.DONT_KILL_APP
        )
      }
      promise.resolve(id)
    } catch (e: Exception) {
      promise.reject("ICONO_ERROR", e.message, e)
    }
  }
}
`;

const codigoPaquete = (paquete) => `package ${paquete}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class IconosPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(IconosModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
`;

const esFiltroLauncher = (filtro) => {
	const acciones = filtro.action || [];
	const categorias = filtro.category || [];
	const tieneMain = acciones.some((a) => a.$?.['android:name'] === 'android.intent.action.MAIN');
	const tieneLauncher = categorias.some(
		(c) => c.$?.['android:name'] === 'android.intent.category.LAUNCHER'
	);
	return tieneMain && tieneLauncher;
};

module.exports = (config) => {
	const paquete = config.android?.package;
	if (!paquete) throw new Error('plugins/iconos.js: falta android.package en app.json.');

	config = withAndroidManifest(config, (c) => {
		const app = c.modResults.manifest.application?.[0];
		if (!app) {
			throw new Error(
				'plugins/iconos.js: no se encontró <application> en AndroidManifest.xml.'
			);
		}

		const actividades = app.activity || [];
		const principal = actividades.find(
			(a) =>
				a.$?.['android:name'] === '.MainActivity' ||
				a.$?.['android:name']?.endsWith('.MainActivity')
		);
		if (!principal) {
			throw new Error(
				'plugins/iconos.js: no se encontró .MainActivity en AndroidManifest.xml.'
			);
		}

		// Quitamos MAIN/LAUNCHER de MainActivity para que vivan en los <activity-alias>.
		if (Array.isArray(principal['intent-filter'])) {
			principal['intent-filter'] = principal['intent-filter'].filter(
				(f) => !esFiltroLauncher(f)
			);
		}
		principal.$['android:exported'] = 'true';

		app['activity-alias'] = (app['activity-alias'] || []).filter(
			(al) => !ALIASES.some((item) => item.alias === al.$?.['android:name'])
		);

		for (const item of ALIASES) {
			app['activity-alias'].push({
				$: {
					'android:name': item.alias,
					'android:enabled': item.porDefecto ? 'true' : 'false',
					'android:exported': 'true',
					'android:icon': item.icon,
					'android:roundIcon': item.roundIcon,
					'android:label': '@string/app_name',
					'android:targetActivity': '.MainActivity',
				},
				'intent-filter': [
					{
						action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
						category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
					},
				],
			});
		}

		return c;
	});

	config = withDangerousMod(config, [
		'android',
		(c) => {
			const main = path.join(c.modRequest.platformProjectRoot, 'app', 'src', 'main');
			const origen = path.join(c.modRequest.projectRoot, 'assets', 'iconos');
			const dirDrawable = path.join(main, 'res', 'drawable-xxxhdpi');
			const dirMipmap = path.join(main, 'res', 'mipmap-xxxhdpi');
			const dirAnyDpi = path.join(main, 'res', 'mipmap-anydpi-v26');

			fs.mkdirSync(dirDrawable, { recursive: true });
			fs.mkdirSync(dirMipmap, { recursive: true });
			fs.mkdirSync(dirAnyDpi, { recursive: true });

			for (const item of ALIASES) {
				if (item.porDefecto) continue;
				const full = path.join(origen, `${item.archivo}.png`);
				const fg = path.join(origen, `${item.archivo}-fg.png`);
				const bg = path.join(origen, `${item.archivo}-bg.png`);

				fs.copyFileSync(
					fg,
					path.join(dirDrawable, `ic_launcher_${item.recurso}_foreground.png`)
				);
				fs.copyFileSync(
					bg,
					path.join(dirDrawable, `ic_launcher_${item.recurso}_background.png`)
				);
				fs.copyFileSync(full, path.join(dirMipmap, `ic_launcher_${item.recurso}.png`));
				fs.copyFileSync(
					full,
					path.join(dirMipmap, `ic_launcher_${item.recurso}_round.png`)
				);

				const xml = xmlAdaptativo(item.recurso);
				fs.writeFileSync(
					path.join(dirAnyDpi, `ic_launcher_${item.recurso}.xml`),
					xml,
					'utf8'
				);
				fs.writeFileSync(
					path.join(dirAnyDpi, `ic_launcher_${item.recurso}_round.xml`),
					xml,
					'utf8'
				);
			}

			const dirJava = path.join(main, 'java', ...paquete.split('.'));
			fs.mkdirSync(dirJava, { recursive: true });
			fs.writeFileSync(path.join(dirJava, 'IconosModule.kt'), codigoModulo(paquete), 'utf8');
			fs.writeFileSync(
				path.join(dirJava, 'IconosPackage.kt'),
				codigoPaquete(paquete),
				'utf8'
			);
			return c;
		},
	]);

	config = withMainApplication(config, (c) => {
		let src = c.modResults.contents;
		if (!src.includes('IconosPackage()')) {
			const patron = /PackageList\(this\)\.packages\.apply\s*\{/;
			if (!patron.test(src)) {
				throw new Error(
					'plugins/iconos.js: cambió la plantilla de MainApplication.kt; revisa el registro de paquetes.'
				);
			}
			src = src.replace(patron, (m) => `${m}\n          add(IconosPackage())`);
		}
		c.modResults.contents = src;
		return c;
	});

	return config;
};
