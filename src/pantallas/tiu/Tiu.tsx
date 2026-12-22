import LottieView from 'lottie-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
	BackHandler,
	Image,
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type Falla } from '../../app/useSesion';
import { F } from '../../diseno/letras';
import {
	estadoTiu,
	fechaTiu,
	horaExacta,
	HORAS_TIU,
	nombreTiu,
	type Alumno,
	type ComprobacionTiu,
} from '../../upc/miupc';
import { useEstadoTiuAndroid, useSinCapturas } from '../../telefono/relojTiu';
import { SIN_FOTO } from '../perfil/CambiarFoto';

const FONDO_LOTTIE = require('../../../assets/fondo-tiu-claro.json');
/** Los colores de la TIU oficial. No siguen el tema de la app. */
const C = {
	fondo: '#F9FAFF',
	tarjeta: '#FFFFFF',
	texto: '#1F2733',
	suave: '#42526A',
	rojo: '#E50A17',
	fuerte: '#000000',
	lila: '#DBD9FF',
	linea: '#CCD9EC',
	franja: '#F1F3FF',
};
const AIRE_ARRIBA = 29.6;
const AIRE_ABAJO = 71.4;

type Props = {
	alumno: Alumno;
	foto: string | null;
	comprobado: number;
	comprobacionTiu?: ComprobacionTiu;
	falla: Falla | null;
	actualizando: boolean;
	onEntrar: () => void;
	onActualizar: () => void;
	onVolver: () => void;
};

/** Misma disposición y fondo que la TIU oficial, siempre con los datos que envía UPC. */
export function Tiu({
	alumno,
	foto,
	comprobado,
	comprobacionTiu,
	falla,
	actualizando,
	onEntrar,
	onActualizar,
	onVolver,
}: Props) {
	useSinCapturas();
	const [ahora, setAhora] = useState(() => new Date());
	const fecha = useMemo(() => fechaTiu(ahora), [ahora]);
	const { bottom } = useSafeAreaInsets();
	// Regla medida en la oficial con doce pantallas: ancho menos 180, o lo que quepa entre la fecha y la tarjeta.
	// En pantallas muy cortas la oficial llega a esconder la foto; aquí queda en 100 y se desliza.
	const [libre, setLibre] = useState({ width: 0, height: 0 });
	const circulo = libre.height
		? Math.max(100, Math.min(libre.width - 180, libre.height - AIRE_ARRIBA - AIRE_ABAJO))
		: 0;

	useEffect(() => {
		const reloj = setInterval(() => setAhora(new Date()), 250);
		return () => clearInterval(reloj);
	}, []);

	const estadoAndroid = useEstadoTiuAndroid(alumno.estado, comprobacionTiu);
	const estado =
		Platform.OS === 'android'
			? estadoAndroid
			: estadoTiu(alumno.estado, comprobado, ahora.getTime());
	return (
		<View style={s.todo}>
			<Barra onVolver={onVolver} />
			{estado === null ? null : estado !== 'vigente' ? (
				<View style={s.aviso}>
					<Text style={s.tituloAviso}>
						{estado === 'inactivo'
							? 'TIU no disponible'
							: 'Hay que comprobar tu matrícula'}
					</Text>
					<Text style={s.textoAviso}>
						{estado === 'inactivo'
							? `UPC indica que tu estado es "${alumno.estado}".`
							: estado === 'vencida'
								? `Pasaron ${HORAS_TIU} horas desde la última comprobación. Conéctate a internet y actualiza.`
								: 'Conéctate a internet y actualiza para comprobar tu matrícula.'}
					</Text>
					{!!falla && <Text style={s.textoAviso}>{falla.texto}</Text>}
					<Pressable
						style={s.boton}
						onPress={falla?.entrar ? onEntrar : onActualizar}
						disabled={actualizando}
						accessibilityRole="button"
					>
						<Text style={s.botonTexto}>
							{actualizando
								? 'Actualizando…'
								: falla?.entrar
									? 'Iniciar sesión'
									: 'Actualizar'}
						</Text>
					</Pressable>
				</View>
			) : (
				<View style={s.todo}>
					<FondoLottie />
					<View
						style={[s.franja, { height: bottom, bottom: -bottom }]}
						pointerEvents="none"
					/>
					<ScrollView contentContainerStyle={s.contenido}>
						<View style={s.reloj}>
							<Text style={s.hora}>{horaExacta(ahora)}</Text>
						</View>
						<Text style={s.fecha}>{fecha}</Text>
						<View
							style={s.centroFoto}
							onLayout={(ev) => setLibre(ev.nativeEvent.layout)}
						>
							<View style={s.aire} />
							<View
								style={[
									s.marcoFoto,
									{ width: circulo, height: circulo, borderRadius: circulo / 2 },
								]}
							>
								<Image
									source={foto ? { uri: foto } : SIN_FOTO.claro}
									accessibilityLabel={foto ? 'Foto del alumno' : 'Sin foto'}
									style={
										foto
											? {
													width: circulo,
													height: circulo,
													resizeMode: 'contain',
												}
											: {
													height: circulo,
													width: circulo * (289 / 254),
													resizeMode: 'cover',
												}
									}
								/>
							</View>
							<View style={s.aireAbajo} />
						</View>
						<View style={s.tarjeta}>
							<Text style={s.nombre} textBreakStrategy="simple">
								{nombreTiu(alumno)}
							</Text>
							<Text style={s.etiqueta}>Código de alumno:</Text>
							<Text style={s.valor}>{alumno.codAlumno}</Text>
							<Text style={s.etiqueta}>ID Banner:</Text>
							<Text style={s.valor}>{alumno.idBanner}</Text>
							<Text style={[s.valor, s.carrera]}>{alumno.carrera.toUpperCase()}</Text>
							<View style={s.filaCampus}>
								<View style={s.pin}>
									<View style={s.aguja} />
									<View style={s.bolita}>
										<View style={s.brillo} />
									</View>
								</View>
								<Text style={s.campus}>Campus {alumno.campus}</Text>
							</View>
						</View>
					</ScrollView>
				</View>
			)}
		</View>
	);
}

/** Encabezado con flecha. El botón atrás del teléfono hace lo mismo que la flecha. */
function Barra({ onVolver }: { onVolver: () => void }) {
	const volver = useRef(onVolver);
	useEffect(() => {
		volver.current = onVolver;
	});
	useEffect(() => {
		const atras = BackHandler.addEventListener('hardwareBackPress', () => {
			volver.current();
			return true;
		});
		return () => atras.remove();
	}, []);
	return (
		<View style={s.barra}>
			<Pressable
				onPress={onVolver}
				style={s.volver}
				accessibilityRole="button"
				accessibilityLabel="Volver"
			>
				<View style={s.flecha} />
			</Pressable>
			<Text style={s.titulo} accessibilityRole="header">
				TIU VIRTUAL
			</Text>
		</View>
	);
}

/** La app oficial estira el fondo hasta llenar la pantalla; LottieView no tiene ese modo, por eso se escala a mano. */
function FondoLottie() {
	const [t, setT] = useState({ width: 0, height: 0 });
	const alto = (t.width * 702) / 440;
	return (
		<View
			style={[StyleSheet.absoluteFill, s.fondo]}
			pointerEvents="none"
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			onLayout={(ev) => setT(ev.nativeEvent.layout)}
		>
			{alto > 0 && (
				<LottieView
					source={FONDO_LOTTIE}
					autoPlay
					loop
					style={{
						width: t.width,
						height: alto,
						transform: [{ scaleY: t.height / alto }],
					}}
				/>
			)}
		</View>
	);
}

// Medidas tomadas de la TIU oficial en doce tamaños de pantalla.
const s = StyleSheet.create({
	todo: { flex: 1, backgroundColor: C.fondo },
	barra: {
		flexDirection: 'row',
		alignItems: 'center',
		height: 61,
		borderBottomWidth: 1,
		borderColor: C.linea,
	},
	volver: { width: 72, height: 60, alignItems: 'center', justifyContent: 'center' },
	flecha: {
		width: 11,
		height: 11,
		borderLeftWidth: 3,
		borderBottomWidth: 3,
		borderColor: C.rojo,
		transform: [{ rotate: '45deg' }],
		marginLeft: 4,
	},
	// Solano queda más alta en Android que en la vista web: lineHeight la baja hasta la altura de la oficial.
	titulo: {
		fontFamily: F.rotulo,
		fontSize: 19.8,
		lineHeight: 24,
		color: C.fuerte,
	},
	aviso: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
	tituloAviso: {
		fontFamily: F.texto,
		fontWeight: '700',
		fontSize: 20,
		textAlign: 'center',
		color: C.texto,
	},
	textoAviso: {
		fontFamily: F.texto,
		fontSize: 16,
		lineHeight: 23,
		textAlign: 'center',
		color: C.texto,
	},
	boton: {
		minHeight: 52,
		justifyContent: 'center',
		paddingHorizontal: 28,
		borderRadius: 26,
		backgroundColor: C.rojo,
	},
	botonTexto: { fontFamily: F.texto, fontWeight: '700', fontSize: 16, color: '#FFFFFF' },
	fondo: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
	// Continúa el color con que termina el fondo detrás de la barra de gestos o botones del teléfono.
	franja: { position: 'absolute', left: 0, right: 0, backgroundColor: C.franja },
	contenido: { flexGrow: 1 },
	reloj: {
		alignSelf: 'center',
		backgroundColor: C.lila,
		borderRadius: 8,
		paddingHorizontal: 22,
		paddingVertical: 8,
		marginTop: 20,
	},
	hora: { fontFamily: F.texto, fontSize: 36, color: C.fuerte },
	fecha: {
		fontFamily: F.texto,
		fontSize: 16,
		color: C.suave,
		textAlign: 'center',
		marginTop: 8,
	},
	centroFoto: {
		flexGrow: 1,
		paddingTop: AIRE_ARRIBA,
		paddingBottom: AIRE_ABAJO,
		alignItems: 'center',
	},
	// Lo que sobra de alto se reparte 3 a 7, medido en la oficial.
	aire: { flexGrow: 3 },
	aireAbajo: { flexGrow: 7 },
	// Sin color propio, así las nubes se ven a los costados de la foto vertical.
	marcoFoto: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
	tarjeta: {
		backgroundColor: C.tarjeta,
		borderRadius: 12,
		marginHorizontal: 20,
		marginBottom: 40,
		paddingHorizontal: 16,
		paddingVertical: 20,
		alignItems: 'center',
	},
	// Si no entra, pasa a otra línea sin achicar la letra, como en la oficial.
	nombre: {
		fontFamily: F.tiu,
		fontSize: 39.7,
		lineHeight: 46.5,
		paddingTop: 3,
		color: C.rojo,
		textAlign: 'center',
		marginBottom: 4.1,
	},
	// Sin lineHeight: con letra grande Android lo agranda menos que la letra y los renglones se juntan.
	etiqueta: {
		fontFamily: F.texto,
		fontSize: 13.6,
		includeFontPadding: false,
		color: C.suave,
	},
	valor: {
		fontFamily: F.texto,
		fontWeight: '700',
		fontSize: 16,
		includeFontPadding: false,
		color: C.suave,
		marginTop: 6.9,
		marginBottom: 10.5,
	},
	carrera: { textAlign: 'center', marginTop: 9, marginBottom: 7.5 },
	filaCampus: { flexDirection: 'row', alignItems: 'center', gap: 8 },
	campus: {
		fontFamily: F.texto,
		fontSize: 16,
		includeFontPadding: false,
		color: C.suave,
	},
	pin: { width: 16, height: 15, alignItems: 'center' },
	bolita: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#DE3434' },
	brillo: {
		width: 2.5,
		height: 2.5,
		borderRadius: 1.25,
		marginTop: 2,
		marginLeft: 3.5,
		backgroundColor: '#FFB3A8',
	},
	aguja: {
		position: 'absolute',
		top: 7,
		width: 1.5,
		height: 7.5,
		backgroundColor: '#85766F',
	},
});
