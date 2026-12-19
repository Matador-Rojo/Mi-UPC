import { useEffect, useMemo, useRef } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { type WebView } from 'react-native-webview';
import {
	ENTRAR_EN_FOTOS,
	esMensajeDeFotos,
	esUrlFotoS3,
	fotoValidada,
	guionFotos,
	origenFotos,
	PAGINA_ACCESO_FOTOS,
	PORTAL_FOTOS,
} from './portalFotos';
import { Web } from './Web';

export type ResultadoFotos = { aviso: string; foto?: string };

const MS_ORIGEN = 'https://login.microsoftonline.com';
const AVISOS: Record<string, string> = {
	otraCuenta: 'Fotos UPC abrió con otra cuenta.',
	sinFecha: 'Fotos UPC no permitió distinguir la última foto aprobada.',
	sinImagen: 'Fotos UPC mostró la foto, pero la app no pudo leer el JPG.',
	sinAprobada: 'No se encontró una foto aprobada en Fotos UPC.',
	sinCuenta: 'La app no pudo verificar la cuenta de Fotos UPC.',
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

	const cerrar = (r: ResultadoFotos) => {
		if (terminado.current) return;
		terminado.current = true;
		resultado.current(r);
	};

	useEffect(() => {
		const reloj = setTimeout(() => {
			const { enMicrosoft, enAcceso } = estado.current;
			cerrar({
				aviso: enMicrosoft
					? 'Fotos UPC pidió confirmar tu cuenta en Microsoft.'
					: enAcceso
						? 'Fotos UPC no abrió con la sesión de Mi UPC.'
						: 'Fotos UPC tardó demasiado en responder.',
			});
		}, 20_000);
		return () => clearTimeout(reloj);
	}, []);

	const revisar = (url: string) => {
		if (url === 'about:blank') return true;
		const origen = origenFotos(url);
		if (origen === PORTAL_FOTOS || origen === MS_ORIGEN) {
			const ruta = origen === PORTAL_FOTOS ? new URL(url).pathname : '';
			if (origen === MS_ORIGEN) estado.current.fueAMicrosoft = true;
			estado.current.enMicrosoft = origen === MS_ORIGEN;
			estado.current.enAcceso = origen !== PORTAL_FOTOS || ruta.endsWith('/login');
			estado.current.enPagina = origen === PORTAL_FOTOS && ruta === '/actualizar-tiu';
			return true;
		}
		cerrar({ aviso: 'Fotos UPC redirigió a una página que la app no puede abrir.' });
		return false;
	};

	const inyectar = (url: string) => {
		if (origenFotos(url) !== PORTAL_FOTOS) return;
		const ruta = new URL(url).pathname;
		if (ruta === '/actualizar-tiu/login' && !estado.current.fueAMicrosoft)
			web.current?.injectJavaScript(ENTRAR_EN_FOTOS);
		else if (ruta === '/actualizar-tiu') {
			estado.current.enPagina = true;
			web.current?.injectJavaScript(guion);
		}
	};

	const descargarFoto = async (urlSegura: string, cuentaMensaje: string) => {
		try {
			const resp = await fetch(urlSegura, { credentials: 'omit', redirect: 'error' });
			if (!resp.ok || !/^image\/jpeg(?:;|$)/i.test(resp.headers.get('content-type') || ''))
				return cerrar({ aviso: AVISOS.sinImagen });
			const blob = await resp.blob();
			if (blob.size > 500_000 || blob.size < 4) return cerrar({ aviso: AVISOS.sinImagen });
			const dataUrl = await new Promise<string | null>((ok) => {
				const lector = new FileReader();
				lector.onerror = () => ok(null);
				lector.onload = () => ok(typeof lector.result === 'string' ? lector.result : null);
				lector.readAsDataURL(blob);
			});
			const foto = fotoValidada({ cuenta: cuentaMensaje, foto: dataUrl }, cuenta);
			if (!foto) return cerrar({ aviso: AVISOS.sinImagen });
			const { width, height } = await Image.getSize(foto);
			cerrar(
				width > 0 && height > 0
					? { aviso: 'Foto aprobada guardada para el TIU.', foto }
					: { aviso: AVISOS.sinImagen }
			);
		} catch {
			cerrar({ aviso: AVISOS.sinImagen });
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
				originWhitelist={['*']}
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
				onMessage={(e) => {
					if (!esMensajeDeFotos(e.nativeEvent.url, estado.current.enPagina)) return;
					if (e.nativeEvent.data.length > 4_096)
						return cerrar({ aviso: AVISOS.sinImagen });
					try {
						const mensaje = JSON.parse(e.nativeEvent.data);
						if (mensaje?.estado === 'descargar') {
							const urlSegura = esUrlFotoS3(mensaje.url);
							if (!urlSegura || mensaje.cuenta !== cuenta.toUpperCase())
								return cerrar({ aviso: AVISOS.sinImagen });
							void descargarFoto(urlSegura, mensaje.cuenta);
						} else if (
							typeof mensaje?.estado === 'string' &&
							Object.hasOwn(AVISOS, mensaje.estado)
						) {
							cerrar({ aviso: AVISOS[mensaje.estado] });
						}
					} catch {}
				}}
				onError={() => cerrar({ aviso: 'No se pudo abrir Fotos UPC.' })}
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
