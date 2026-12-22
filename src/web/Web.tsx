import { useEffect, useRef, useState, type Ref } from 'react';
import { AppState } from 'react-native';
import { WebView, type WebViewProps } from 'react-native-webview';
import { coincideOrigenWeb } from './mensajesWeb';
import { esCargable } from '../upc/miupc';

type Props = Omit<WebViewProps, 'onMessage'> & {
	ref?: Ref<WebView<object>>;
	/** La página se va a abrir de nuevo desde su dirección inicial. */
	onReinicio?: () => void;
} & (
		| { origenMensajes: string; onMessage: NonNullable<WebViewProps['onMessage']> }
		| { origenMensajes?: never; onMessage?: never }
	);

/**
 * WebView que se recupera solo. Con poca memoria, el teléfono cierra la página mientras estás en otra app
 * (por ejemplo, buscando el código de verificación) y sin esto queda en blanco para siempre.
 */
export function Web({ onReinicio, origenMensajes, onMessage, ...props }: Props) {
	const [caida, setCaida] = useState(false);
	const abierta = useRef(0);

	const alCaer = (e: any) => {
		// Si vuelve a caer enseguida y a la vista, reabrirla sería un bucle.
		if (AppState.currentState === 'active' && Date.now() - abierta.current < 5_000)
			props.onError?.(e);
		else setCaida(true);
	};

	useEffect(() => {
		if (!caida) return;
		const volver = () => {
			abierta.current = Date.now();
			onReinicio?.();
			setCaida(false);
		};
		if (AppState.currentState === 'active') return volver();
		// Reabrirla en segundo plano gastaría la memoria que el teléfono acaba de pedir.
		const sub = AppState.addEventListener(
			'change',
			(estado) => estado === 'active' && volver()
		);
		return () => sub.remove();
	}, [caida, onReinicio]);

	return caida ? null : (
		<WebView
			{...props}
			// Sin esto, la librería pasa a otras apps del teléfono todo enlace que no sea http(s).
			originWhitelist={['*']}
			onMessage={
				onMessage &&
				((e) => {
					if (coincideOrigenWeb(e.nativeEvent.url, origenMensajes)) onMessage(e);
				})
			}
			onShouldStartLoadWithRequest={(r) =>
				esCargable(r.url) && (props.onShouldStartLoadWithRequest?.(r) ?? true)
			}
			onRenderProcessGone={alCaer}
			onContentProcessDidTerminate={alCaer}
		/>
	);
}
