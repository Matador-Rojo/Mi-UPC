import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
	ActivityIndicator,
	Image,
	Modal,
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { type WebView } from 'react-native-webview';
import { enModos, useEstilos } from './estilo';
import { normalizarFotoDataUrl } from './portalFotos';
import { firmaDeEdicion, PAGINA_REVISOR, revisar, sonMedidas, URL_REVISOR } from './revisor';
import { Web } from './Web';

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
// El revisor solo atrapa los casos claros; detectarlo todo exige un servidor o una IA externa, y se decidió no usarlos.
const CONFIRMA = [
	'Eres tú, en una foto real y actual de estudio, no una selfie',
	'No tiene filtros, retoques ni inteligencia artificial',
	'No tiene sellos ni enmendaduras',
	'No llevas escote, polo deportivo, ropa de fiesta ni uniforme con logotipo',
];

/** Silueta que se ve mientras no hay foto. */
export const SIN_FOTO = {
	claro: require('../assets/sin-foto.jpg'),
	oscuro: require('../assets/sin-foto-oscuro.jpg'),
};

type Props = {
	actual: string | null;
	onCambiar: (foto: string | null) => void;
	onCerrar: () => void;
};
type Resultado = { foto: string; problemas: string[] };

export function CambiarFoto({ actual, onCambiar, onCerrar }: Props) {
	const { modo, C, e, s } = useEstilos(estilos);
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
	return (
		<Modal animationType="slide" onRequestClose={onCerrar}>
			<StatusBar style={modo === 'claro' ? 'dark' : 'light'} />
			<SafeAreaProvider>
				<SafeAreaView style={s.pantalla}>
					<ScrollView contentContainerStyle={s.contenido}>
						<View style={[e.fila, s.cabecera]}>
							<Text style={[e.titulo, s.todo]} accessibilityRole="header">
								Foto del TIU
							</Text>
							<Pressable onPress={onCerrar} hitSlop={12} accessibilityRole="button">
								<Text style={s.enlace}>Cerrar</Text>
							</Pressable>
						</View>
						<View style={s.marco}>
							<Image
								source={
									elegida || actual
										? { uri: resultado?.foto ?? elegida ?? actual! }
										: SIN_FOTO[modo]
								}
								style={elegida || actual ? s.foto : s.sinFoto}
								accessibilityLabel="Vista previa de la foto"
							/>
						</View>
						<View accessibilityLiveRegion="polite" style={s.bloque}>
							{revisando && (
								<>
									<ActivityIndicator color={C.rojo} />
									<Text style={[e.suave, s.centro]}>
										{listo ? 'Revisando tu foto…' : 'Preparando el revisor…'}
									</Text>
								</>
							)}
							{error && <Text style={[e.texto, s.mal]}>{error}</Text>}
							{cumple && (
								<Text style={[e.texto, s.bien]}>✓ Pasó la revisión automática</Text>
							)}
							{!!resultado?.problemas.length && (
								<>
									<Text style={[e.texto, s.mal]}>
										Esta foto no se puede usar:
									</Text>
									{resultado.problemas.map((x) => (
										<Text key={x} style={e.texto}>
											✕ {x}
										</Text>
									))}
								</>
							)}
						</View>
						{cumple && (
							<>
								<View style={s.bloque}>
									<Text style={[e.texto, s.fuerte]}>
										Esto es tu responsabilidad
									</Text>
									<Text style={e.suave}>
										La app revisa la foto, pero no puede detectarlo todo. Al
										usarla, declaras que:
									</Text>
									{CONFIRMA.map((x) => (
										<Text key={x} style={e.texto}>
											• {x}
										</Text>
									))}
								</View>
								<Pressable
									style={e.boton}
									onPress={() => onCambiar(resultado.foto)}
									accessibilityRole="button"
								>
									<Text style={e.botonTexto}>Confirmo y uso esta foto</Text>
								</Pressable>
							</>
						)}
						<View style={s.bloque}>
							<Text style={[e.texto, s.fuerte]}>Obligatorio</Text>
							{OBLIGATORIO.map((x) => (
								<Text key={x} style={e.texto}>
									• {x}
								</Text>
							))}
							<Text style={[e.texto, s.mal]}>No se aceptará</Text>
							{[
								...NO_SE_ACEPTA,
								...(cumple
									? []
									: [
											'Selfies, filtros, retoques, sellos ni inteligencia artificial',
											'Escote, polo deportivo, ropa de fiesta o uniforme con logotipo',
										]),
							].map((x) => (
								<Text key={x} style={e.texto}>
									• {x}
								</Text>
							))}
							<Text style={e.suave}>
								La app encuadra tu foto sola, sin cortar la cabeza. Se analiza en
								este teléfono y no se envía a nadie.
							</Text>
						</View>
						<View style={[e.fila, s.acciones]}>
							<Pressable
								style={s.opcion}
								disabled={revisando}
								onPress={() => elegir(false)}
								accessibilityRole="button"
							>
								<Text style={s.enlace}>Elegir de galería</Text>
							</Pressable>
							<Pressable
								style={s.opcion}
								disabled={revisando}
								onPress={() => elegir(true)}
								accessibilityRole="button"
							>
								<Text style={s.enlace}>Tomar foto</Text>
							</Pressable>
						</View>
						{actual && (
							<Pressable
								onPress={() => onCambiar(null)}
								hitSlop={12}
								style={s.quitar}
								accessibilityRole="button"
							>
								<Text style={e.suave}>Quitar mi foto</Text>
							</Pressable>
						)}
					</ScrollView>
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
				</SafeAreaView>
			</SafeAreaProvider>
		</Modal>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		pantalla: { flex: 1, backgroundColor: C.fondo },
		contenido: { padding: 20, gap: 18 },
		cabecera: { alignItems: 'center' },
		todo: { flex: 1 },
		// Mismo círculo que el TIU: se ve tal como va a quedar.
		marco: {
			width: 250,
			height: 250,
			borderRadius: 125,
			overflow: 'hidden',
			alignSelf: 'center',
			alignItems: 'center',
			backgroundColor: '#FFFFFF',
		},
		foto: { width: 208, height: 250 },
		sinFoto: { width: 285, height: 250 },
		bloque: { gap: 6 },
		centro: { textAlign: 'center' },
		fuerte: { fontWeight: '700' },
		bien: { color: C.bien, fontWeight: '700', textAlign: 'center' },
		mal: { color: C.rojo, fontWeight: '700' },
		enlace: { color: C.rojo, fontWeight: '700', fontFamily: 'PublicSans', fontSize: 15 },
		acciones: { gap: 12 },
		opcion: {
			flex: 1,
			alignItems: 'center',
			paddingVertical: 14,
			borderRadius: 12,
			borderWidth: 1,
			borderColor: C.rojo,
		},
		quitar: { alignSelf: 'center' },
		oculto: { position: 'absolute', width: 1, height: 1, opacity: 0 },
	})
);
