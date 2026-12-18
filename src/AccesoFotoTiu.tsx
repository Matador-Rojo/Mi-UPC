import * as Crypto from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';
import { useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { F } from './estilo';
import {
	base64Url,
	canjearCodigoApp,
	claveFotoTiu,
	ErrorSesion,
	ErrorUpc,
	esRetornoApp,
	leerFotoTiu,
	leerRetornoApp,
	ORIGEN_APP,
	urlAccesoApp,
	type Alumno,
} from './miupc';
import { Web } from './Web';

const ORIGENES_PERMITIDOS = ['https://*', ORIGEN_APP];
const SOPORTADO = Platform.OS !== 'web';

export function useFotoTiu(alumno: Alumno, oid: string | undefined, onFoto: (uri: string) => void) {
	const [abierto, setAbierto] = useState(false);
	const [avance, setAvance] = useState('');
	const [error, setError] = useState('');
	const [pedirCuenta, setPedirCuenta] = useState(false);
	const intento = useRef<symbol | null>(null);
	const oidRef = useRef(oid);
	const alumnoRef = useRef(alumno);
	const onFotoRef = useRef(onFoto);
	useEffect(() => {
		oidRef.current = oid;
		alumnoRef.current = alumno;
		onFotoRef.current = onFoto;
	});

	// Tiu se monta con key={alumno.codUsuario}, así que al cambiar de cuenta el estado se reinicia solo.
	useEffect(() => {
		return () => {
			intento.current = null;
		};
	}, [alumno.codUsuario]);

	const abrir = () => {
		const guardada = Storage.getItemSync(claveFotoTiu(alumnoRef.current.codUsuario));
		if (guardada) {
			onFotoRef.current(guardada);
			return;
		}
		if (!SOPORTADO || intento.current || abierto) return;
		setError('');
		setAbierto(true);
	};

	const cancelar = () => setAbierto(false);

	const fallar = (mensaje: string) => {
		setAbierto(false);
		setError(mensaje);
	};

	const completar = async (code: string, verificador: string, nonce: string) => {
		if (intento.current) return;
		const actual = Symbol();
		intento.current = actual;
		setAbierto(false);
		setError('');
		setAvance('Validando sesión…');
		try {
			const actualAlumno = alumnoRef.current;
			const acceso = await canjearCodigoApp(code, verificador, nonce, {
				codigo: actualAlumno.codUsuario,
				oid: oidRef.current,
			});
			if (intento.current !== actual) return;
			setAvance('Descargando foto…');
			const uri = await leerFotoTiu(acceso, actualAlumno, Storage, (imagen) =>
				Image.getSize(imagen)
			);
			if (intento.current === actual) {
				setPedirCuenta(false);
				onFotoRef.current(uri);
			}
		} catch (e) {
			if (intento.current === actual) {
				if (e instanceof ErrorSesion) setPedirCuenta(true);
				setError(
					e instanceof ErrorSesion || e instanceof ErrorUpc
						? e.message
						: 'No se pudo completar el acceso a la foto.'
				);
			}
		} finally {
			if (intento.current === actual) {
				intento.current = null;
				setAvance('');
			}
		}
	};

	return { abierto, avance, error, pedirCuenta, abrir, cancelar, fallar, completar };
}

type PropsPanel = {
	alumno: Alumno;
	actualizando: boolean;
	avance: string;
	error: string;
	onActualizar: () => void;
	onAbrir: () => void;
};

export function AccesoFotoTiu({
	alumno,
	actualizando,
	avance,
	error,
	onActualizar,
	onAbrir,
}: PropsPanel) {
	const faltaNivel = !alumno.codNivel?.trim();
	const ocupada = !!avance || (faltaNivel && actualizando);
	const mensaje = !SOPORTADO
		? 'La descarga de la foto solo está disponible en la app móvil.'
		: avance ||
			error ||
			(faltaNivel && actualizando
				? 'Consultando tu perfil…'
				: faltaNivel
					? 'Actualiza tu perfil para descargar la foto de tu TIU.'
					: 'Inicia sesión una vez en Mi UPC para guardar tu foto. Luego el TIU se mostrará directo.');
	return (
		<View style={s.panel}>
			<Text
				style={[s.mensaje, !!error && !avance && s.mensajeError]}
				accessibilityLiveRegion="polite"
			>
				{mensaje}
			</Text>
			{SOPORTADO && !ocupada && (
				<Pressable
					accessibilityRole="button"
					style={s.boton}
					onPress={faltaNivel ? onActualizar : onAbrir}
				>
					<Text style={s.botonTexto}>
						{faltaNivel
							? 'Actualizar perfil'
							: error
								? 'Intentar de nuevo'
								: 'Iniciar sesión en Mi UPC'}
					</Text>
				</Pressable>
			)}
		</View>
	);
}

type PropsVista = {
	codigo: string;
	pedirCuenta: boolean;
	onCodigo: (code: string, verificador: string, nonce: string) => void;
	onCancelar: () => void;
	onError: (mensaje: string) => void;
};

/** Abre el inicio de sesión oficial de Mi UPC (Microsoft + PKCE) y captura el retorno msauth:// sin salir de la app. */
export function VistaAccesoFotoTiu({
	codigo,
	pedirCuenta,
	onCodigo,
	onCancelar,
	onError,
}: PropsVista) {
	const [url, setUrl] = useState<string>();
	const terminado = useRef(false);
	const pkce = useRef({ verificador: '', estado: '', nonce: '' });
	const onErrorRef = useRef(onError);
	useEffect(() => {
		onErrorRef.current = onError;
	});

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
				urlAccesoApp({
					reto: base64Url(reto),
					estado: pkce.current.estado,
					nonce: pkce.current.nonce,
					codigo,
					pedirCuenta,
				})
			);
		})().catch(() => {
			if (!terminado.current) {
				terminado.current = true;
				onErrorRef.current('No se pudo preparar el inicio de sesión.');
			}
		});
		return () => {
			vivo = false;
		};
	}, [codigo, pedirCuenta]);

	const revisar = (destino: string) => {
		if (esRetornoApp(destino)) {
			if (terminado.current) return false;
			terminado.current = true;
			const retorno = leerRetornoApp(destino, pkce.current.estado);
			if ('error' in retorno) {
				if (retorno.error === 'cancelado') onCancelar();
				else
					onError(
						retorno.detalle
							? `Microsoft no completó el acceso (${retorno.detalle}).`
							: 'Microsoft no completó el acceso a la foto.'
					);
				return false;
			}
			onCodigo(retorno.code, pkce.current.verificador, pkce.current.nonce);
			return false;
		}
		return /^(https:|about:)/.test(destino);
	};

	return (
		<View style={s.vista}>
			<View style={s.barra}>
				<Pressable onPress={onCancelar} style={s.cancelar} accessibilityRole="button">
					<Text style={s.cancelarTexto}>Cancelar</Text>
				</Pressable>
				<Text style={s.tituloBarra} numberOfLines={1}>
					Iniciar sesión en Mi UPC
				</Text>
			</View>
			{!!url && (
				<Web
					source={{ uri: url }}
					originWhitelist={ORIGENES_PERMITIDOS}
					onShouldStartLoadWithRequest={(r) => revisar(r.url)}
					onLoadStart={(e) => {
						if (esRetornoApp(e.nativeEvent.url)) revisar(e.nativeEvent.url);
					}}
					onNavigationStateChange={(nav) => {
						if (esRetornoApp(nav.url)) revisar(nav.url);
					}}
					onError={(e) => {
						const u = e.nativeEvent?.url;
						if (u && esRetornoApp(u)) {
							revisar(u);
							return;
						}
						if (terminado.current) return;
						terminado.current = true;
						onError('No hay conexión con Microsoft.');
					}}
					renderError={() => <View style={s.vista} />}
					startInLoadingState
				/>
			)}
		</View>
	);
}

const s = StyleSheet.create({
	panel: {
		marginHorizontal: 20,
		marginBottom: 16,
		paddingHorizontal: 18,
		paddingVertical: 14,
		borderRadius: 12,
		backgroundColor: 'rgba(255, 255, 255, 0.92)',
		alignItems: 'center',
		gap: 10,
	},
	mensaje: {
		fontFamily: F.texto,
		fontSize: 14,
		lineHeight: 20,
		textAlign: 'center',
		color: '#45546C',
	},
	mensajeError: { color: '#B40020' },
	boton: {
		minHeight: 46,
		paddingHorizontal: 20,
		borderRadius: 10,
		backgroundColor: '#EB0029',
		alignItems: 'center',
		justifyContent: 'center',
	},
	botonTexto: {
		fontFamily: F.texto,
		fontWeight: '600',
		color: '#FFFFFF',
		fontSize: 15,
		textAlign: 'center',
	},
	vista: { flex: 1, backgroundColor: '#FFFFFF' },
	barra: {
		flexDirection: 'row',
		alignItems: 'center',
		minHeight: 52,
		borderBottomWidth: 1,
		borderColor: '#D4DEEF',
		paddingRight: 16,
	},
	cancelar: { minHeight: 48, paddingHorizontal: 16, justifyContent: 'center' },
	cancelarTexto: { fontFamily: F.editorial, color: '#EB0029', fontSize: 15, fontWeight: '600' },
	tituloBarra: {
		flex: 1,
		fontFamily: F.editorial,
		fontSize: 15,
		fontWeight: '600',
		color: '#141B32',
	},
});
