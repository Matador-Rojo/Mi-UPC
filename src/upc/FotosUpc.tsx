import { useEffect, useMemo, useRef } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { type WebView } from 'react-native-webview';
import {
	ENTRAR_EN_FOTOS,
	esMensajeDeFotos,
	esUrlFotoS3,
	fotoValidada,
	guionFotos,
	MAX_BYTES_FOTO,
	origenFotos,
	PAGINA_ACCESO_FOTOS,
	PORTAL_FOTOS,
} from './portalFotos';
import { registrar } from '../telefono/registro';
import { Web } from '../web/Web';

export type ResultadoFotos = { aviso: string; foto?: string };

const MS_ORIGEN = 'https://login.microsoftonline.com';
const AVISOS: Record<string, string> = {
	otraCuenta: 'Fotos UPC abrió con otra cuenta.',
	sinFecha: 'Fotos UPC no permitió distinguir la última foto aprobada.',
	sinImagen: 'Fotos UPC mostró la foto, pero la app no pudo leer la imagen.',
	sinAprobada: 'No se encontró una foto aprobada en Fotos UPC.',
	sinCuenta: 'La app no pudo verificar la cuenta de Fotos UPC.',
};

const rutaSegura = (url: string) => {
	try {
		const u = new URL(url);
		return u.hostname + u.pathname;
	} catch {
		return 'url_invalida';
	}
};

export function FotosUpc({
	cuenta,
	onResultado,
}: {
	cuenta: string;
	onResultado: (r: ResultadoFotos) => void;
}) {
	const web = useRef<WebView<object>>(null);
	const guion = useMemo(() => guionFotos(cuenta), [cuenta]);
	const terminado = useRef(false);
	const estado = useRef({
		enAcceso: false,
		enMicrosoft: false,
		fueAMicrosoft: false,
		enPagina: false,
	});
	const resultado = useRef(onResultado);
	useEffect(() => {
		resultado.current = onResultado;
	});

	const cerrar = (r: ResultadoFotos, detalle?: string) => {
		if (terminado.current) return;
		terminado.current = true;
		registrar(
			'FotosUPC',
			`${r.foto ? 'OK' : 'Fin'}: ${r.aviso}${detalle ? ` (${detalle})` : ''}`
		);
		resultado.current(r);
	};

	useEffect(() => {
		registrar('FotosUPC', 'Iniciando búsqueda automática de foto');
		const reloj = setTimeout(() => {
			const { enMicrosoft, enAcceso } = estado.current;
			cerrar(
				{
					aviso: enMicrosoft
						? 'Fotos UPC pidió confirmar tu cuenta en Microsoft.'
						: enAcceso
							? 'Fotos UPC no abrió con la sesión de Mi UPC.'
							: 'Fotos UPC tardó demasiado en responder.',
				},
				`timeout ms=${enMicrosoft} acc=${enAcceso}`
			);
		}, 20_000);
		return () => clearTimeout(reloj);
	}, []);

	const revisar = (url: string) => {
		if (url === 'about:blank') return true;
		const origen = origenFotos(url);
		if (origen === PORTAL_FOTOS || origen === MS_ORIGEN) {
			const ruta = origen === PORTAL_FOTOS ? new URL(url).pathname : '';
			if (origen === MS_ORIGEN && !estado.current.fueAMicrosoft) {
				registrar('FotosUPC', 'Saltó a Microsoft con cookies');
				estado.current.fueAMicrosoft = true;
			}
			estado.current.enMicrosoft = origen === MS_ORIGEN;
			estado.current.enAcceso = origen !== PORTAL_FOTOS || ruta.endsWith('/login');
			estado.current.enPagina = origen === PORTAL_FOTOS && ruta === '/actualizar-tiu';
			return true;
		}
		cerrar(
			{ aviso: 'Fotos UPC redirigió a una página que la app no puede abrir.' },
			`bloqueado=${rutaSegura(url)}`
		);
		return false;
	};

	const inyectar = (url: string) => {
		if (origenFotos(url) !== PORTAL_FOTOS) return;
		const ruta = new URL(url).pathname;
		if (ruta === '/actualizar-tiu/login' && !estado.current.fueAMicrosoft) {
			web.current?.injectJavaScript(ENTRAR_EN_FOTOS);
		} else if (ruta === '/actualizar-tiu') {
			if (!estado.current.enPagina) registrar('FotosUPC', 'Entró a /actualizar-tiu');
			estado.current.enPagina = true;
			web.current?.injectJavaScript(guion);
		}
	};

	const descargarFoto = async (urlSegura: string, cuentaMensaje: string) => {
		try {
			// no-store: el enlace firmado y la foto no quedan en la caché de red del teléfono.
			const resp = await fetch(urlSegura, {
				credentials: 'omit',
				headers: { 'Cache-Control': 'no-store' },
			});
			const tipo = (resp.headers.get('content-type') || '')
				.split(';')[0]
				.trim()
				.toLowerCase();
			if (!resp.ok) {
				return cerrar({ aviso: AVISOS.sinImagen }, `s3_http=${resp.status}`);
			}
			if (
				tipo &&
				!tipo.startsWith('image/') &&
				tipo !== 'application/octet-stream' &&
				tipo !== 'binary/octet-stream'
			) {
				return cerrar({ aviso: AVISOS.sinImagen }, `tipo_no_imagen=${tipo}`);
			}
			const blob = await resp.blob();
			registrar(
				'FotosUPC',
				`S3 ok status=${resp.status} tipo=${tipo || 'vacio'} bytes=${blob.size}`
			);
			if (blob.size > MAX_BYTES_FOTO || blob.size < 4) {
				return cerrar({ aviso: AVISOS.sinImagen }, `tamano=${blob.size}`);
			}
			const dataUrl = await new Promise<string | null>((ok) => {
				const lector = new FileReader();
				lector.onerror = () => ok(null);
				lector.onload = () => ok(typeof lector.result === 'string' ? lector.result : null);
				lector.readAsDataURL(blob);
			});
			const foto = fotoValidada({ cuenta: cuentaMensaje, foto: dataUrl }, cuenta);
			if (!foto) {
				return cerrar({ aviso: AVISOS.sinImagen }, 'formato_invalido');
			}
			const { width, height } = await Image.getSize(foto);
			if (width > 0 && height > 0) {
				cerrar(
					{ aviso: 'Foto aprobada guardada para el TIU.', foto },
					`${width}x${height}`
				);
			} else {
				cerrar({ aviso: AVISOS.sinImagen }, 'dimensiones=0');
			}
		} catch (err) {
			cerrar({ aviso: AVISOS.sinImagen }, `error_descarga=${(err as Error)?.name || 'red'}`);
		}
	};

	return (
		<View
			style={estilos.oculto}
			pointerEvents="none"
			importantForAccessibility="no-hide-descendants"
			accessibilityElementsHidden
		>
			<Web
				ref={web}
				source={{ uri: PAGINA_ACCESO_FOTOS }}
				sharedCookiesEnabled
				setSupportMultipleWindows={false}
				onShouldStartLoadWithRequest={(r) =>
					r.isTopFrame === false
						? r.url === 'about:blank' ||
							origenFotos(r.url) === PORTAL_FOTOS ||
							origenFotos(r.url) === MS_ORIGEN
						: revisar(r.url)
				}
				onLoadStart={(e) => revisar(e.nativeEvent.url)}
				injectedJavaScriptBeforeContentLoaded={guion}
				onLoadEnd={(e) => inyectar(e.nativeEvent.url)}
				onNavigationStateChange={(nav) => {
					if (nav.url && revisar(nav.url) && !nav.loading) inyectar(nav.url);
				}}
				origenMensajes={PORTAL_FOTOS}
				onMessage={(e) => {
					if (!esMensajeDeFotos(e.nativeEvent.url, estado.current.enPagina)) return;
					if (e.nativeEvent.data.length > 8_192) {
						return cerrar({ aviso: AVISOS.sinImagen }, 'msg_muy_largo');
					}
					try {
						const mensaje = JSON.parse(e.nativeEvent.data);
						const detalle =
							typeof mensaje?.detalle === 'string' ? mensaje.detalle : undefined;
						if (mensaje?.estado === 'descargar') {
							registrar('FotosUPC', `Foto detectada (${detalle || 'ok'})`);
							const urlSegura = esUrlFotoS3(mensaje.url);
							if (!urlSegura || mensaje.cuenta !== cuenta.toUpperCase()) {
								return cerrar({ aviso: AVISOS.sinImagen }, 'url_rechazada');
							}
							void descargarFoto(urlSegura, mensaje.cuenta);
						} else if (
							typeof mensaje?.estado === 'string' &&
							Object.hasOwn(AVISOS, mensaje.estado)
						) {
							cerrar({ aviso: AVISOS[mensaje.estado] }, detalle || mensaje.estado);
						}
					} catch {
						// Ignorar otros mensajes del sitio.
					}
				}}
				onError={(e) =>
					cerrar(
						{ aviso: 'No se pudo abrir Fotos UPC.' },
						`webview=${e.nativeEvent.code}`
					)
				}
			/>
		</View>
	);
}

const estilos = StyleSheet.create({
	oculto: {
		position: 'absolute',
		left: -400,
		width: 390,
		height: 780,
		opacity: 0,
		overflow: 'hidden',
	},
});
