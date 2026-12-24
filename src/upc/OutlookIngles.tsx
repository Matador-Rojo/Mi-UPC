import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { type WebView } from 'react-native-webview';
import { Web } from '../web/Web';
import {
	correoDeOutlook,
	guionOutlook,
	MS_OUTLOOK,
	OUTLOOK,
	PERSONAS_OUTLOOK,
	type ConsultaOutlook,
} from './portalOutlook';

// La vista de escritorio de Personas incluye el directorio y sus direcciones en los resultados.
const VISTA_ESCRITORIO =
	'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

const aUrl = (url: string) => {
	try {
		return new URL(url);
	} catch {
		return null;
	}
};

const enPersonas = (url: string) => {
	const u = aUrl(url);
	return !!u && u.origin === OUTLOOK && /^\/people(?:\/|$)/.test(u.pathname);
};

/** La página de Outlook entra con sus cookies de Microsoft y solo entrega correos del directorio. */
export function OutlookIngles({
	cuenta,
	consultas,
	onCorreo,
}: {
	cuenta: string;
	/** Mientras es `null`, la página ya va cargando en paralelo con Blackboard. */
	consultas: ConsultaOutlook[] | null;
	onCorreo: (consulta: ConsultaOutlook, correo: string) => void;
}) {
	const web = useRef<WebView<object>>(null);
	const inyectado = useRef(false);
	const [paginaLista, setPaginaLista] = useState(false);
	const [fin, setFin] = useState(false);
	const vacia = consultas !== null && !consultas.length;
	const plazo = consultas
		? 22_000 + consultas.reduce((suma, consulta) => suma + (consulta.alumno ? 2800 : 8000), 0)
		: 30_000;

	useEffect(() => {
		if (fin || vacia) return;
		const reloj = setTimeout(() => setFin(true), plazo);
		return () => clearTimeout(reloj);
	}, [fin, plazo, vacia]);

	useEffect(() => {
		if (fin || vacia || !paginaLista || !consultas?.length || inyectado.current) return;
		inyectado.current = true;
		web.current?.injectJavaScript(guionOutlook(cuenta, consultas));
	}, [consultas, cuenta, fin, paginaLista, vacia]);

	if (fin || vacia) return null;

	const marcarLista = (url: string) => {
		if (enPersonas(url)) setPaginaLista(true);
	};

	return (
		<View
			style={s.oculto}
			pointerEvents="none"
			importantForAccessibility="no-hide-descendants"
			accessibilityElementsHidden
		>
			<Web
				ref={web}
				source={{ uri: PERSONAS_OUTLOOK }}
				userAgent={VISTA_ESCRITORIO}
				sharedCookiesEnabled
				setSupportMultipleWindows={false}
				onShouldStartLoadWithRequest={({ url }) => {
					if (url === 'about:blank') return true;
					const u = aUrl(url);
					return !!u && (enPersonas(url) || u.origin === MS_OUTLOOK);
				}}
				onLoadEnd={({ nativeEvent }) => marcarLista(nativeEvent.url)}
				onNavigationStateChange={({ loading, url }) => {
					if (!loading && url) marcarLista(url);
				}}
				onError={() => setFin(true)}
				onHttpError={({ nativeEvent }) => {
					if (nativeEvent.statusCode >= 400 && enPersonas(nativeEvent.url)) setFin(true);
				}}
				origenMensajes={OUTLOOK}
				onMessage={({ nativeEvent }) => {
					if (nativeEvent.data.length > 4096) return;
					try {
						const dato = JSON.parse(nativeEvent.data);
						if (dato?.cuenta !== cuenta.toUpperCase()) return;
						if (dato.fin === true) return setFin(true);
						if (!consultas || !Number.isInteger(dato.indice)) return;
						const consulta = consultas[dato.indice];
						const correo = consulta && correoDeOutlook(consulta, dato.correos, cuenta);
						if (correo) onCorreo(consulta, correo);
					} catch {
						// Solo interesa el mensaje del lector del directorio.
					}
				}}
			/>
		</View>
	);
}

const s = StyleSheet.create({
	oculto: { position: 'absolute', left: -1024, width: 1024, height: 800, opacity: 0 },
});
