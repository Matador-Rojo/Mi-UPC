// Ajustes de seguridad de Android que Expo no ofrece como opción.
const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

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

module.exports = (config) => sinAfinidad(sinCamara(config));
