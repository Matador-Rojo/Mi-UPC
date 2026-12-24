import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { type WebView } from 'react-native-webview';
import { AULA, ENTRAR_AULA, esMiAula, leerMensajeAula, PAGINA_LIGERA } from './blackboard';
import { type Alumno } from '../upc/miupc';
import { type Archivo } from './visor';
import { Web } from '../web/Web';

type Props = {
	alumno: Alumno;
	/** Corre en la página del aula; ver `enElAula`. */
	guion: string;
	onDatos: (datos: unknown) => void;
	onError: (mensaje: string) => void;
	/** Con esto la página queda a la vista cuando responde, y avisa qué archivo o enlace tocó el alumno en ella. */
	onAbrir?: (x: Archivo | string) => void;
	/** Si Microsoft pide algo, avisa con un error en lugar de mostrar su página. */
	enSilencio?: boolean;
};

/** Corre un guion con la sesión del aula. Si no hay, entra con la cuenta de Microsoft de la app, sin mostrar nada mientras no haga falta. */
export function Aula({ alumno, guion, onDatos, onError, onAbrir, enSilencio }: Props) {
	const web = useRef<WebView<object>>(null);
	const [entrando, setEntrando] = useState(false);
	const [visible, setVisible] = useState(false);
	const yaEntro = useRef(false);
	const terminado = useRef(false);
	const visorValidado = useRef(false);

	const terminar = (avisar: () => void) => {
		if (terminado.current) return;
		terminado.current = true;
		avisar();
	};
	const sinRed = () => terminar(() => onError('No hay conexión con el aula virtual.'));

	useEffect(() => {
		if (visible) return;
		// Si Microsoft recuerda la cuenta, entra solo en unos segundos. Si no, espera al alumno: se le muestra la página.
		const reloj = entrando
			? setTimeout(
					() =>
						enSilencio
							? terminar(() => onError('Falta entrar al aula virtual.'))
							: setVisible(true),
					8_000
				)
			: setTimeout(
					() => terminar(() => onError('El aula virtual tardó demasiado en responder.')),
					30_000
				);
		return () => clearTimeout(reloj);
	}, [entrando, enSilencio, onError, visible]);

	/** Devuelve true si la página puede seguir cargando. */
	const revisar = (url: string) => {
		// Al llegar a /ultra el aula ya dejó su sesión: se vuelve a la página ligera en vez de cargar toda la web.
		if (entrando && url.startsWith(`${AULA}/ultra`)) {
			yaEntro.current = true;
			setEntrando(false);
			setVisible(false);
			return false;
		}
		return /^(https:|about:)/.test(url);
	};

	const recibir = (data: string) => {
		const r = leerMensajeAula(data);
		if (!r) return;
		if ('archivo' in r || 'enlace' in r) {
			if (visorValidado.current) onAbrir?.('archivo' in r ? r.archivo : r.enlace);
			return;
		}
		if ('estado' in r) {
			if (r.estado === 401 && !yaEntro.current) setEntrando(true);
			else if (r.estado === 0) sinRed();
			else
				terminar(() =>
					onError(
						r.estado === 401
							? 'El aula virtual no aceptó tu sesión. Intenta de nuevo.'
							: r.estado === 403 || r.estado === 404
								? 'El aula virtual ya no deja ver este contenido.'
								: 'El aula virtual no respondió bien. Intenta más tarde.'
					)
				);
			return;
		}
		// Quedó abierto con la cuenta de otra persona: se entra de nuevo con la de la app, que reemplaza esa sesión.
		if (!esMiAula(r.yo, alumno)) {
			if (yaEntro.current)
				terminar(() =>
					onError(
						'El aula virtual quedó abierta con otra cuenta. Se cierra sola en unas 3 horas.'
					)
				);
			else setEntrando(true);
			return;
		}
		const { datos } = r;
		terminar(() => {
			onDatos(datos);
			if (onAbrir) {
				visorValidado.current = true;
				setVisible(true);
			}
		});
	};

	// Lo que puede quedar a la vista mide la pantalla desde antes, para que el WebView no debute con zoom.
	const marcoCompleto = !enSilencio;
	return (
		<View
			style={marcoCompleto ? [StyleSheet.absoluteFill, !visible && s.invisible] : s.oculto}
			pointerEvents={visible ? 'auto' : 'none'}
			importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
			accessibilityElementsHidden={!visible}
		>
			<Web
				ref={web}
				source={{ uri: entrando ? ENTRAR_AULA : PAGINA_LIGERA }} // Sin `incognito`: en Android borraría las cookies de toda la app.
				setSupportMultipleWindows={false}
				allowsFullscreenVideo
				allowsInlineMediaPlayback
				downloadingMessage="Guardando en Descargas…"
				lackPermissionToDownloadMessage="Falta el permiso para guardar archivos."
				onShouldStartLoadWithRequest={(r) => revisar(r.url)}
				// Android no siempre avisa de las redirecciones en el evento anterior.
				onLoadStart={(e) => revisar(e.nativeEvent.url)}
				onLoadEnd={(e) => {
					if (!entrando && !terminado.current && e.nativeEvent.url === PAGINA_LIGERA)
						web.current?.injectJavaScript(guion);
				}}
				origenMensajes={AULA}
				onMessage={(e) => recibir(e.nativeEvent.data)}
				onError={sinRed}
				onReinicio={() => {
					visorValidado.current = false;
					if (!terminado.current) return;
					// Ya estaba a la vista: se dibuja otra vez.
					terminado.current = false;
					setVisible(false);
				}}
			/>
		</View>
	);
}

const s = StyleSheet.create({
	oculto: { position: 'absolute', width: 1, height: 1, opacity: 0 },
	invisible: { opacity: 0 },
});
