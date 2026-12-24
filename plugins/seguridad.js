// Ajustes de seguridad de Android que Expo no ofrece como opción.
const fs = require('fs');
const path = require('path');
const {
	withAndroidManifest,
	withDangerousMod,
	withMainApplication,
} = require('expo/config-plugins');

// 1. Ninguna página dentro de la app puede usar la cámara ni el micrófono.
// react-native-webview concede la cámara a cualquier página si la app ya tiene ese permiso (lo pide
// la foto del TIU), sin preguntar, y no ofrece cómo impedirlo desde JavaScript. Ninguna página de
// la app los necesita: la foto se toma con la cámara del teléfono, fuera del WebView.
// Se corrige en su código de Android al armar; si una versión nueva lo cambia, el armado se detiene.
const RUTA =
	'node_modules/react-native-webview/android/src/main/java/com/reactnativecommunity/webview/RNCWebChromeClient.java';
const ANTES = 'public void onPermissionRequest(final PermissionRequest request) {';
const MARCA = '/* Mi UPC: sin cámara ni micrófono */';

const sinCamara = (config) =>
	withDangerousMod(config, [
		'android',
		(c) => {
			const archivo = path.join(c.modRequest.projectRoot, RUTA);
			const codigo = fs.readFileSync(archivo, 'utf8');
			if (codigo.includes(MARCA)) return c;
			if (codigo.split(ANTES).length !== 2)
				throw new Error(
					`plugins/seguridad.js: no se encontró onPermissionRequest en ${RUTA}.`
				);
			// `if (true)`: Java no acepta código inalcanzable después de un return suelto.
			fs.writeFileSync(
				archivo,
				codigo.replace(ANTES, `${ANTES} ${MARCA} if (true) { request.deny(); return; }`)
			);
			return c;
		},
	]);

// 2. Otra app no puede meter su ventana dentro de la tarea de Mi UPC (StrandHogg, en Android
// antiguos): sin afinidad, ninguna actividad ajena puede declarar la misma. Lo recomienda Google.
const sinAfinidad = (config) =>
	withAndroidManifest(config, (c) => {
		const app = c.modResults.manifest.application?.[0];
		const principal = app?.activity?.find((a) => a.$['android:name'] === '.MainActivity');
		if (!principal) throw new Error('plugins/seguridad.js: no se encontró .MainActivity.');
		principal.$['android:taskAffinity'] = '';
		return c;
	});

const moduloPrivacidad = (paquete) => `package ${paquete}

import android.app.ActivityManager
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

class PrivacidadModule(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName(): String = "PrivacidadApp"

  @ReactMethod
  fun borrarDatos(promesa: Promise) {
    try {
      val actividad = ctx.getSystemService(ActivityManager::class.java)
      promesa.resolve(actividad?.clearApplicationUserData() == true)
    } catch (_: SecurityException) {
      promesa.resolve(false)
    }
  }
}

class PrivacidadPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(PrivacidadModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
`;

function conBorradoLocal(config) {
	const paquete = config.android?.package;
	if (!paquete) throw new Error('plugins/seguridad.js: falta android.package.');
	config = withDangerousMod(config, [
		'android',
		(c) => {
			const directorio = path.join(
				c.modRequest.platformProjectRoot,
				'app',
				'src',
				'main',
				'java',
				...paquete.split('.')
			);
			fs.mkdirSync(directorio, { recursive: true });
			fs.writeFileSync(
				path.join(directorio, 'PrivacidadModule.kt'),
				moduloPrivacidad(paquete)
			);
			return c;
		},
	]);
	return withMainApplication(config, (c) => {
		const src = c.modResults.contents;
		if (!src.includes('PrivacidadPackage()')) {
			const patron = /PackageList\(this\)\.packages\.apply\s*\{/;
			if (!patron.test(src))
				throw new Error(
					'plugins/seguridad.js: no se encontró la lista de paquetes nativos.'
				);
			c.modResults.contents = src.replace(
				patron,
				(m) => `${m}\n          add(PrivacidadPackage())`
			);
		}
		return c;
	});
}

// El puente antiguo de Android no identifica el marco que envió el mensaje.
const PUENTE_ANDROID =
	'node_modules/react-native-webview/android/src/main/java/com/reactnativecommunity/webview/RNCWebView.java';
const PUENTE_IOS = 'node_modules/react-native-webview/apple/RNCWebViewImpl.m';
const MARCA_PUENTE = '/* Mi UPC: mensajes del marco principal */';

function reemplazarUnaVez(codigo, antes, despues) {
	const partes = codigo.split(antes);
	if (partes.length !== 2)
		throw new Error('plugins/seguridad.js: cambió el puente de react-native-webview.');
	return partes.join(despues);
}

function limitarPuente(config, plataforma, ruta, aplicar) {
	return withDangerousMod(config, [
		plataforma,
		(c) => {
			const archivo = path.join(c.modRequest.projectRoot, ruta);
			const codigo = fs.readFileSync(archivo, 'utf8');
			const seguro = aplicar(codigo);
			if (seguro !== codigo) fs.writeFileSync(archivo, seguro);
			return c;
		},
	]);
}

function conOrigenDeMensajes(config) {
	config = limitarPuente(config, 'android', PUENTE_ANDROID, (codigo) => {
		const anteriores =
			'Set.of("https://aulavirtual.upc.edu.pe", "https://fotos.upc.edu.pe", "https://appassets.androidplatform.net"),';
		const origenes = anteriores.replace('"),', '", "https://outlook.cloud.microsoft"),');
		if (codigo.includes(MARCA_PUENTE))
			return codigo.includes(origenes)
				? codigo
				: reemplazarUnaVez(codigo, anteriores, origenes);
		const recibir = 'RNCWebView.this.onMessage(message.getData(), sourceOrigin.toString());';
		codigo = reemplazarUnaVez(
			codigo,
			recibir,
			`${MARCA_PUENTE}\n                if (isMainFrame) ${recibir}`
		);
		codigo = reemplazarUnaVez(codigo, 'Set.of("*"),', origenes);
		return reemplazarUnaVez(
			codigo,
			/ else \{\s+if \(fallbackBridge == null\) \{\s+fallbackBridge = new RNCWebViewBridge\(webView\);\s+addJavascriptInterface\(fallbackBridge, JAVASCRIPT_INTERFACE\);\s+\}\s+\}/,
			''
		);
	});
	return limitarPuente(config, 'ios', PUENTE_IOS, (codigo) => {
		if (codigo.includes(MARCA_PUENTE)) return codigo;
		const recibir = '} else if ([message.name isEqualToString:MessageHandlerName]) {';
		return reemplazarUnaVez(
			codigo,
			recibir,
			`${recibir}\n    ${MARCA_PUENTE}\n    if (!message.frameInfo.isMainFrame || !message.frameInfo.request.URL) return;`
		);
	});
}

module.exports = (config) => conOrigenDeMensajes(conBorradoLocal(sinAfinidad(sinCamara(config))));
