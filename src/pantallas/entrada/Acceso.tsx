import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
	base64Url,
	canjearCodigo,
	ErrorRed,
	ErrorSesion,
	esPaginaDeAcceso,
	leerRetorno,
	REDIRECCION,
	urlAcceso,
	type Acceso as Sesion,
} from '../../upc/miupc';
import { Web } from '../../web/Web';

type Props = {
	/** Silencioso: renueva con la sesión de Microsoft ya abierta, sin mostrar nada. */
	silencioso: boolean;
	/** Exige la contraseña aunque Microsoft todavía recuerde la sesión. */
	pedirClave?: boolean;
	codigo?: string;
	onListo: (s: Sesion) => void;
	onError: (motivo: 'sesion' | 'red' | 'servicio', mensaje: string) => void;
};

/** La contraseña se escribe en la página de Microsoft; la app solo lee la dirección de retorno. */
export function Acceso({ silencioso, pedirClave, codigo, onListo, onError }: Props) {
	const [url, setUrl] = useState<string>();
	const [intento, setIntento] = useState(0);
	const terminado = useRef(false);
	const pkce = useRef({ verificador: '', estado: '', nonce: '' });
	const onErrorRef = useRef(onError);

	useEffect(() => {
		onErrorRef.current = onError;
	});

	const fallar = useCallback((motivo: 'sesion' | 'red' | 'servicio', mensaje: string) => {
		if (terminado.current) return;
		terminado.current = true;
		onErrorRef.current(motivo, mensaje);
	}, []);

	useEffect(() => {
		let vivo = true;
		(async () => {
			const verificador = base64Url(btoa(String.fromCharCode(...Crypto.getRandomBytes(32))));
			const reto = await Crypto.digestStringAsync(
				Crypto.CryptoDigestAlgorithm.SHA256,
				verificador,
				{ encoding: Crypto.CryptoEncoding.BASE64 }
			);
			if (!vivo) return;
			pkce.current = { verificador, estado: Crypto.randomUUID(), nonce: Crypto.randomUUID() };
			setUrl(
				urlAcceso({
					reto: base64Url(reto),
					estado: pkce.current.estado,
					nonce: pkce.current.nonce,
					silencioso,
					pedirClave,
					codigo,
				})
			);
		})().catch(() => fallar('red', 'No se pudo preparar el inicio de sesión.'));
		const reloj = silencioso
			? setTimeout(() => fallar('red', 'No hay conexión con Microsoft.'), 30_000)
			: undefined;
		return () => {
			vivo = false;
			clearTimeout(reloj);
		};
	}, [codigo, fallar, pedirClave, silencioso]);

	/** Devuelve true si la página puede seguir cargando. */
	const revisar = (destino: string) => {
		if (!destino.startsWith(REDIRECCION)) return esPaginaDeAcceso(destino);
		if (terminado.current) return false;
		const retorno = leerRetorno(destino, pkce.current.estado);
		if ('error' in retorno) {
			fallar(
				retorno.error === 'interaccion' ? 'sesion' : 'red',
				retorno.error === 'interaccion'
					? 'Tu sesión UPC venció.'
					: 'Microsoft no completó el inicio de sesión.'
			);
			return false;
		}
		terminado.current = true;
		canjearCodigo(retorno.code, pkce.current.verificador, pkce.current.nonce).then(
			onListo,
			(e) =>
				onError(
					e instanceof ErrorSesion
						? 'sesion'
						: e instanceof ErrorRed
							? 'red'
							: 'servicio',
					e.message
				)
		);
		return false;
	};

	const sinRed = () => {
		if (terminado.current) return;
		// Al volver a la app la red puede tardar un momento: se prueba una vez más antes de avisar.
		if (silencioso && !intento) setTimeout(() => setIntento(1), 2_000);
		else fallar('red', 'No hay conexión con Microsoft.');
	};

	if (!url) return null;
	return (
		<Web
			key={intento}
			source={{ uri: url }}
			onShouldStartLoadWithRequest={(r) => revisar(r.url)}
			// Android no siempre avisa de las redirecciones en el evento anterior.
			onLoadStart={(e) => revisar(e.nativeEvent.url)}
			onError={sinRed}
			startInLoadingState={!silencioso}
		/>
	);
}
