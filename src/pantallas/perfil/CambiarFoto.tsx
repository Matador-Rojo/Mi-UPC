import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, StyleSheet, View } from 'react-native';
import { type WebView } from 'react-native-webview';
import { Icono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Boton, Grupo, Tarjeta } from '../../diseno/piezas';
import { enModos, esOscuro, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { normalizarFotoDataUrl } from '../../upc/portalFotos';
import { Web } from '../../web/Web';
import { firmaDeEdicion, PAGINA_REVISOR, revisar, sonMedidas, URL_REVISOR } from './revisor';

// Lista oficial del trámite "Foto Pregrado y EPE" de UPC, más lo que pide el carné universitario.
const OBLIGATORIO = [
	'Fondo completamente blanco, liso y sin sombras',
	'De frente, mirando a la cámara, con la cabeza y los hombros rectos',
	'Expresión neutra, ojos bien abiertos y boca cerrada',
	'Cara completa, todo el cabello y los hombros',
	'A color, nítida y con luz pareja',
	'Solo tú, en una foto formal de estudio',
];
const NO_SE_ACEPTA = [
	'Lentes de ningún tipo, gorra, capucha ni accesorios',
	'Ropa sin mangas, manos o brazos a la vista',
];
/** Lo que el revisor no puede ver; al pasar, se confirma aparte. */
const TAMPOCO = [
	'Selfies, filtros, retoques, sellos ni inteligencia artificial',
	'Escote, polo deportivo, ropa de fiesta o uniforme con logotipo',
];
// El revisor solo atrapa los casos claros; detectarlo todo exige un servidor o una IA externa, y se decidió no usarlos.
const CONFIRMA = [
	'Eres tú, en una foto real y actual de estudio, no una selfie',
	'No tiene filtros, retoques ni inteligencia artificial',
	'No tiene sellos ni enmendaduras',
	'No llevas escote, polo deportivo, ropa de fiesta ni uniforme con logotipo',
];

/** Silueta que se ve mientras no hay foto. */
export const SIN_FOTO = {
	claro: require('../../../assets/sin-foto.jpg'),
	oscuro: require('../../../assets/sin-foto-oscuro.jpg'),
};

type Props = {
	actual: string | null;
	onCambiar: (foto: string | null) => void;
	onVolver: () => void;
};
type Resultado = { foto: string; problemas: string[] };

/** Elegir la foto del TIU y ver qué dice el revisor, que corre en este teléfono. */
export function CambiarFoto({ actual, onCambiar, onVolver }: Props) {
	const { modo, C, s } = useEstilos(estilos);
	const revisor = useRef<WebView<object>>(null);
	const averiado = useRef(false);
	const [listo, setListo] = useState(false);
	const [intento, setIntento] = useState(0);
	const [elegida, setElegida] = useState<string | null>(null);
	const [resultado, setResultado] = useState<Resultado | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (listo && elegida)
			revisor.current?.injectJavaScript(`window.revisar(${JSON.stringify(elegida)}); true;`);
	}, [listo, elegida]);
	useEffect(() => {
		if (!elegida || resultado) return;
		const reloj = setTimeout(fallar, 30_000);
		return () => clearTimeout(reloj);
	}, [elegida, resultado]);

	async function elegir(camara: boolean) {
		setError(null);
		if (Platform.OS !== 'android')
			return setError('El revisor de fotos está disponible en Android.');
		if (camara && !(await ImagePicker.requestCameraPermissionsAsync()).granted)
			return setError('Permite usar la cámara para tomarte la foto.');
		const opciones: ImagePicker.ImagePickerOptions = {
			mediaTypes: ['images'],
			quality: 0.7,
			base64: true,
			exif: true,
		};
		const r = await (camara
			? ImagePicker.launchCameraAsync(opciones)
			: ImagePicker.launchImageLibraryAsync(opciones));
		const imagen = r.assets?.[0];
		if (!imagen?.base64) return;
		const app = firmaDeEdicion(imagen.exif);
		if (app) {
			setElegida(null);
			setResultado(null);
			return setError(`Esta foto pasó por ${app}. Usa la original, sin filtros ni edición.`);
		}
		if (averiado.current) {
			averiado.current = false;
			setIntento((n) => n + 1); // Vuelve a abrir el revisor solo cuando hace falta.
		}
		setResultado(null);
		setElegida(`data:${imagen.mimeType ?? 'image/jpeg'};base64,${imagen.base64}`);
	}

	function recibir(datos: string) {
		let mensaje: unknown;
		try {
			mensaje = JSON.parse(datos);
		} catch {
			return fallar();
		}
		if (!mensaje || typeof mensaje !== 'object' || !('tipo' in mensaje)) return fallar();
		if (mensaje.tipo === 'listo') return setListo(true);
		if (mensaje.tipo === 'medidas' && 'medidas' in mensaje && 'foto' in mensaje) {
			const foto = normalizarFotoDataUrl(mensaje.foto);
			if (foto && sonMedidas(mensaje.medidas)) {
				return setResultado({ foto, problemas: revisar(mensaje.medidas) });
			}
		}
		fallar();
	}
	// Sin revisión no se acepta ninguna foto.
	function fallar() {
		setElegida(null);
		setResultado(null);
		setError('No se pudo revisar la foto. Vuelve a intentarlo.');
		setListo(false);
		averiado.current = true;
	}

	const revisando = !!elegida && !resultado;
	const cumple = resultado?.problemas.length === 0;
	const vista = resultado?.foto ?? elegida ?? actual;
	return (
		<>
			<Subpantalla titulo="Foto del TIU" onVolver={onVolver}>
				<View style={s.marco}>
					<Image
						source={
							vista ? { uri: vista } : SIN_FOTO[esOscuro(modo) ? 'oscuro' : 'claro']
						}
						style={vista ? s.foto : s.sinFoto}
						accessibilityLabel="Vista previa de la foto"
					/>
				</View>
				{(revisando || error || resultado) && (
					<View accessibilityLiveRegion="polite" style={s.resultado}>
						{revisando && (
							<>
								<ActivityIndicator color={C.texto} />
								<T c="suave" style={s.centro}>
									{listo ? 'Revisando tu foto…' : 'Preparando el revisor…'}
								</T>
							</>
						)}
						{error && (
							<T l="cuerpoFuerte" style={s.centro}>
								{error}
							</T>
						)}
						{cumple && (
							<T l="cuerpoFuerte" style={s.centro}>
								Pasó la revisión automática
							</T>
						)}
						{!!resultado?.problemas.length && (
							<Tarjeta style={s.lista}>
								<T l="cuerpoFuerte">Esta foto no se puede usar</T>
								<Puntos textos={resultado.problemas} icono="x" />
							</Tarjeta>
						)}
					</View>
				)}
				{cumple && (
					<Grupo titulo="Esto es tu responsabilidad">
						<Tarjeta style={s.lista}>
							<T c="suave">
								La app revisa la foto, pero no puede detectarlo todo. Al usarla,
								declaras que:
							</T>
							<Puntos textos={CONFIRMA} />
						</Tarjeta>
						<Boton
							texto="Confirmo y uso esta foto"
							onPress={() => onCambiar(resultado.foto)}
						/>
					</Grupo>
				)}
				<View style={s.botones}>
					<View style={s.todo}>
						<Boton
							tipo="suave"
							texto="Galería"
							apagado={revisando}
							onPress={() => void elegir(false)}
						/>
					</View>
					<View style={s.todo}>
						<Boton
							tipo={cumple ? 'suave' : 'principal'}
							icono="camera"
							texto="Cámara"
							apagado={revisando}
							onPress={() => void elegir(true)}
						/>
					</View>
				</View>
				<Grupo titulo="Obligatorio">
					<Tarjeta style={s.lista}>
						<Puntos textos={OBLIGATORIO} icono="check-circle" />
					</Tarjeta>
				</Grupo>
				<Grupo titulo="No se aceptará">
					<Tarjeta style={s.lista}>
						<Puntos textos={cumple ? NO_SE_ACEPTA : [...NO_SE_ACEPTA, ...TAMPOCO]} />
					</Tarjeta>
				</Grupo>
				<T l="detalle" c="suave">
					La app encuadra tu foto sola, sin cortar la cabeza. Se analiza en este teléfono
					y no se envía a nadie.
				</T>
				{actual && (
					<Pressable
						onPress={() => onCambiar(null)}
						style={s.quitar}
						accessibilityRole="button"
					>
						<T l="detalleFuerte" c="suave">
							Quitar mi foto
						</T>
					</Pressable>
				)}
			</Subpantalla>
			{Platform.OS === 'android' && (
				<View style={s.oculto} pointerEvents="none">
					<Web
						key={intento}
						ref={revisor}
						source={{ html: PAGINA_REVISOR, baseUrl: URL_REVISOR }}
						allowFileAccess={false}
						onShouldStartLoadWithRequest={({ url }) =>
							url === URL_REVISOR || url === 'about:blank'
						}
						origenMensajes={new URL(URL_REVISOR).origin}
						onMessage={(ev) => recibir(ev.nativeEvent.data)}
						onError={fallar}
						onReinicio={() => setListo(false)}
					/>
				</View>
			)}
		</>
	);
}

/** Renglones sueltos; con `icono`, cada uno lleva el suyo. */
function Puntos({ textos, icono }: { textos: string[]; icono?: 'check-circle' | 'x' }) {
	const { modo, C, s } = useEstilos(estilos);
	return textos.map((x) => (
		<View key={x} style={s.punto}>
			{icono && (
				<Icono
					n={icono}
					tam={22}
					relleno={icono === 'check-circle'}
					color={icono === 'x' ? C.texto : modo === 'rojo' ? C.texto : C.bien}
				/>
			)}
			<T style={s.todo}>{x}</T>
		</View>
	));
}

const estilos = enModos(() =>
	StyleSheet.create({
		todo: { flex: 1 },
		centro: { textAlign: 'center' },
		// Mismo círculo que el TIU: se ve tal como va a quedar.
		marco: {
			width: 200,
			height: 200,
			borderRadius: 100,
			overflow: 'hidden',
			alignSelf: 'center',
			alignItems: 'center',
			backgroundColor: '#FFFFFF',
		},
		foto: { width: 166, height: 200 },
		sinFoto: { width: 228, height: 200 },
		resultado: { gap: 10 },
		lista: { gap: 12 },
		punto: { flexDirection: 'row', gap: 12 },
		botones: { flexDirection: 'row', gap: 12 },
		quitar: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
		oculto: { position: 'absolute', width: 1, height: 1, opacity: 0 },
	})
);
