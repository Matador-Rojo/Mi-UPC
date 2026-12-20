const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

const CLIENTE =
	'node_modules/react-native-webview/android/src/main/java/com/reactnativecommunity/webview/RNCWebViewClient.java';
const CLASE = 'public class RNCWebViewClient extends WebViewClient {';
const MARCA = '/* Mi UPC: recursos web locales */';
const FIN = '/* Mi UPC: fin de recursos web locales */';

const ARCHIVOS = {
	'vision_bundle.mjs': 'text/javascript',
	'vision_wasm_internal.js': 'text/javascript',
	'vision_wasm_internal.wasm': 'application/wasm',
	'face_landmarker.task': 'application/octet-stream',
	'selfie_multiclass_256x256.tflite': 'application/octet-stream',
};
const ARCHIVOS_PDF = {
	'legacy/build/pdf.min.mjs': 'text/javascript',
	'legacy/build/pdf.worker.min.mjs': 'text/javascript',
	'wasm/jbig2.wasm': 'application/wasm',
	'wasm/openjpeg.wasm': 'application/wasm',
	'wasm/qcms_bg.wasm': 'application/wasm',
};
const AVISOS_PDF = [
	'LICENSE',
	'wasm/LICENSE_JBIG2',
	'wasm/LICENSE_OPENJPEG',
	'wasm/LICENSE_PDFJS_JBIG2',
	'wasm/LICENSE_PDFJS_OPENJPEG',
	'wasm/LICENSE_PDFJS_QCMS',
	'wasm/LICENSE_QCMS',
];
const REVISOR = [...Object.keys(ARCHIVOS), 'LICENSE', 'NOTICE'];
const PDF = [...Object.keys(ARCHIVOS_PDF), ...AVISOS_PDF];

const RUTAS = {
	...Object.fromEntries(Object.entries(ARCHIVOS).map(([n, t]) => [`/miupc-revisor/${n}`, t])),
	...Object.fromEntries(Object.entries(ARCHIVOS_PDF).map(([n, t]) => [`/miupc-pdf/${n}`, t])),
};

const INTERCEPTOR = `
    ${MARCA}
    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        android.net.Uri url = request.getUrl();
        if (!"appassets.androidplatform.net".equals(url.getHost())) {
            return super.shouldInterceptRequest(view, request);
        }
        String ruta = url.getEncodedPath();
        if ("https".equals(url.getScheme()) && (url.getPort() == -1 || url.getPort() == 443) &&
                url.getUserInfo() == null && "GET".equals(request.getMethod()) && ruta != null) {
            String tipo = null;
            switch (ruta) {
                ${Object.entries(RUTAS)
					.map(([nombre, tipo]) => `case "${nombre}": tipo = "${tipo}"; break;`)
					.join('\n                ')}
                default: break;
            }
            if (tipo != null) {
                try {
                    java.io.InputStream datos = view.getContext().getAssets().open(ruta.substring(1));
                    if (ruta.startsWith("/miupc-pdf/")) {
                        return new WebResourceResponse(tipo, null, 200, "OK",
                                java.util.Collections.singletonMap("Access-Control-Allow-Origin", "https://aulavirtual.upc.edu.pe"), datos);
                    }
                    return new WebResourceResponse(tipo, null, datos);
                } catch (java.io.IOException noDisponible) {
                    // Si falta un recurso local, la solicitud termina aquí.
                }
            }
        }
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                java.util.Collections.emptyMap(), new java.io.ByteArrayInputStream(new byte[0]));
    }
    ${FIN}
`;

function comprobarArchivos(origen, nombres = REVISOR) {
	const huellas = new Map(
		fs
			.readFileSync(path.join(origen, 'huellas.txt'), 'utf8')
			.trim()
			.split(/\r?\n/)
			.map((linea) => {
				const [huella, nombre] = linea.split('  ');
				return [nombre, huella];
			})
	);
	for (const nombre of nombres) {
		const real = createHash('sha256')
			.update(fs.readFileSync(path.join(origen, nombre)))
			.digest('hex');
		if (real !== huellas.get(nombre))
			throw new Error(`El recurso local ${nombre} no coincide con su huella.`);
	}
}

function instalarRecursos(raiz, android) {
	const archivo = path.join(raiz, CLIENTE);
	const codigo = fs.readFileSync(archivo, 'utf8');
	const base = codigo
		.replace(
			/\r?\n    \/\* Mi UPC: revisor local \*\/.*?(?=\r?\n    private static String TAG)/s,
			''
		)
		.replace(
			/\r?\n    \/\* Mi UPC: recursos web locales \*\/.*?\/\* Mi UPC: fin de recursos web locales \*\/\r?\n/s,
			''
		);
	if (base.split(CLASE).length !== 2 || /\s+shouldInterceptRequest\s*\(/.test(base)) {
		throw new Error('plugins/revisor.js: cambió el cliente de react-native-webview.');
	}
	const assets = path.join(android, 'app', 'src', 'main', 'assets');
	for (const [carpeta, ruta, nombres] of [
		['revisor', 'miupc-revisor', REVISOR],
		['pdfjs', 'miupc-pdf', PDF],
	]) {
		const origen = path.join(raiz, 'assets', carpeta);
		comprobarArchivos(origen, nombres);
		for (const nombre of nombres) {
			const destino = path.join(assets, ruta, nombre);
			fs.mkdirSync(path.dirname(destino), { recursive: true });
			fs.copyFileSync(path.join(origen, nombre), destino);
		}
	}
	const actualizado = base.replace(CLASE, CLASE + INTERCEPTOR);
	if (actualizado !== codigo) fs.writeFileSync(archivo, actualizado);
}

module.exports = (config) =>
	withDangerousMod(config, [
		'android',
		(c) => {
			instalarRecursos(c.modRequest.projectRoot, c.modRequest.platformProjectRoot);
			return c;
		},
	]);
module.exports.comprobarArchivos = comprobarArchivos;
module.exports.comprobarPdf = (origen) => comprobarArchivos(origen, PDF);
