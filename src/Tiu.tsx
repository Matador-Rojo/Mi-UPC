import LottieView from 'lottie-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
	Animated,
	BackHandler,
	Easing,
	Image,
	PixelRatio,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import appJson from '../app.json';
import { SIN_FOTO } from './CambiarFoto';
import { enModos, F, useEstilos } from './estilo';
import { estadoTiu, fechaTiu, horaExacta, HORAS_TIU, nombreTiu, type Alumno } from './miupc';

const ES_NIGHTLY = appJson.expo.android.package === 'pe.privado.miupc.nightly';
const FONDO_LOTTIE = require('../assets/fondo-tiu-claro.json');
const AIRE_ARRIBA = 29.6;
const AIRE_ABAJO = 71.4;

// Centro (x, y) y escala de cada nube, sobre un paisaje de 440 x 702 (variante Nightly).
const NUBES = [
	[278.5, 349.5, 0.71287],
	[185.5, 297.5, 0.54455],
	[142.25, 376, 0.35705],
	[361.5, 309.5, 0.35705],
	[23.5, 365.5, 0.2008],
	[60.5, 328.5, 0.35705],
];

type Props = {
	alumno: Alumno;
	foto: string | null;
	comprobado: number;
	actualizando: boolean;
	onActualizar: () => void;
	onVolver: () => void;
};

/**
 * TIU virtual unificado para comparar lado a lado Mi UPC vs Mi UPC Nightly.
 * Ambos comparten foto, cabecera Solano Pro Bold, hora/fecha y apellidos protegidos;
 * solo varían en los 3 puntos en evaluación: alfiler, fondo animado y ajuste de pantalla/letra.
 */
export function Tiu({ alumno, foto, comprobado, actualizando, onActualizar, onVolver }: Props) {
	const { modo, e, s } = useEstilos(estilos);
	const [ahora, setAhora] = useState(() => new Date());
	const fecha = useMemo(() => fechaTiu(ahora), [ahora]);
	const { top, bottom } = useSafeAreaInsets();
	const { width } = useWindowDimensions();
	const [libre, setLibre] = useState({ width: 0, height: 0 });
	const circulo = libre.height
		? Math.max(100, Math.min(libre.width - 180, libre.height - AIRE_ARRIBA - AIRE_ABAJO))
		: 0;
	const t = useMemo(() => medidasNightly(width, PixelRatio.getFontScale()), [width]);

	useEffect(() => {
		const reloj = setInterval(() => setAhora(new Date()), 250);
		return () => clearInterval(reloj);
	}, []);

	const estado = estadoTiu(alumno.estado, comprobado, ahora.getTime());
	return (
		<View style={s.todo}>
			{ES_NIGHTLY && (
				<View
					style={[s.franja, { height: top, top: -top, backgroundColor: '#F8FAFF' }]}
					pointerEvents="none"
				/>
			)}
			<Barra titulo="TIU VIRTUAL" fuenteTitulo={F.tituloTiu} onVolver={onVolver} />
			{estado !== 'vigente' ? (
				<View style={s.aviso}>
					<Text style={[e.titulo, s.centro]}>
						{estado === 'inactivo'
							? 'TIU no disponible'
							: 'Hay que comprobar tu matrícula'}
					</Text>
					<Text style={[e.texto, s.centro]}>
						{estado === 'inactivo'
							? `UPC indica que tu estado es "${alumno.estado}".`
							: `Pasaron más de ${HORAS_TIU} horas desde la última comprobación. Conéctate a internet y actualiza.`}
					</Text>
					<Pressable
						style={e.boton}
						onPress={onActualizar}
						disabled={actualizando}
						accessibilityRole="button"
					>
						<Text style={e.botonTexto}>
							{actualizando ? 'Actualizando…' : 'Actualizar'}
						</Text>
					</Pressable>
				</View>
			) : ES_NIGHTLY ? (
				<View style={s.todo}>
					<View
						style={[
							s.franja,
							{ height: bottom, bottom: -bottom, backgroundColor: '#FFFFFF' },
						]}
						pointerEvents="none"
					/>
					<ScrollView
						contentContainerStyle={s.contenido}
						showsVerticalScrollIndicator={false}
					>
						<View style={t.carne}>
							<Cielo ancho={width} />
							<View style={t.reloj}>
								<Text style={t.hora} allowFontScaling={false}>
									{horaExacta(ahora)}
								</Text>
							</View>
							<View style={t.dia}>
								<Text style={t.fecha} allowFontScaling={false}>
									{fecha}
								</Text>
							</View>
							<View style={t.circulo}>
								<Image
									source={foto ? { uri: foto } : SIN_FOTO.claro}
									style={foto ? t.foto : t.sinFoto}
									fadeDuration={0}
									accessibilityLabel={foto ? 'Foto del alumno' : 'Sin foto'}
								/>
							</View>
							<View style={t.tarjeta}>
								<Text
									style={t.nombre}
									textBreakStrategy="simple"
									allowFontScaling={false}
								>
									{nombreTiu(alumno)}
								</Text>
								<Text style={t.etiqueta} allowFontScaling={false}>
									Código de alumno:
								</Text>
								<Text style={t.valor} allowFontScaling={false}>
									{alumno.codAlumno}
								</Text>
								<Text style={t.etiqueta} allowFontScaling={false}>
									ID Banner:
								</Text>
								<Text style={t.valor} allowFontScaling={false}>
									{alumno.idBanner}
								</Text>
								<Text style={[t.valor, t.carrera]} allowFontScaling={false}>
									{alumno.carrera.toUpperCase()}
								</Text>
								<Text style={t.campus} allowFontScaling={false}>
									📍 Campus {alumno.campus}
								</Text>
							</View>
						</View>
					</ScrollView>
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
									source={foto ? { uri: foto } : SIN_FOTO[modo]}
									accessibilityLabel={foto ? 'Foto del alumno' : 'Sin foto'}
									style={{
										height: circulo,
										width: circulo * (foto ? 212 / 254 : 289 / 254),
									}}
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
export function Barra({
	titulo,
	fuenteTitulo,
	onVolver,
}: {
	titulo: string;
	fuenteTitulo?: string;
	onVolver: () => void;
}) {
	const { s } = useEstilos(estilos);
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
			<Text
				style={[
					s.titulo,
					fuenteTitulo ? { fontFamily: fuenteTitulo, paddingTop: 0 } : null,
				]}
				accessibilityRole="header"
			>
				{titulo}
			</Text>
		</View>
	);
}

/** Fondo vector Lottie de v1.0.1 (Mi UPC). */
function FondoLottie() {
	const { s } = useEstilos(estilos);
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

/** Fondo cielo + nubes de PR #3 sin Lottie (Mi UPC Nightly). */
function Cielo({ ancho }: { ancho: number }) {
	const { s } = useEstilos(estilos);
	const [fase] = useState(() => new Animated.Value(0));
	useEffect(() => {
		const vuelta = Animated.loop(
			Animated.timing(fase, {
				toValue: 1,
				duration: 4000,
				easing: Easing.linear,
				useNativeDriver: true,
			})
		);
		vuelta.start();
		return () => vuelta.stop();
	}, [fase]);
	return (
		<View
			style={s.cielo}
			pointerEvents="none"
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
		>
			<Image source={require('../assets/tiu-cielo.jpg')} style={s.paisaje} fadeDuration={0} />
			<Animated.View
				style={[
					StyleSheet.absoluteFill,
					{
						transform: [
							{
								translateX: fase.interpolate({
									inputRange: [0, 1],
									outputRange: [0, -ancho],
								}),
							},
						],
					},
				]}
			>
				{[0, 440].flatMap((copia) =>
					NUBES.map(([x, y, k]) => (
						<Image
							key={`${copia}-${x}`}
							source={require('../assets/tiu-nube.png')}
							fadeDuration={0}
							style={[
								s.nube,
								{
									left: `${((x + copia - 50.5 * k) / 440) * 100}%`,
									top: `${((y - 16 * k) / 702) * 100}%`,
									width: `${((101 * k) / 440) * 100}%`,
									height: `${((32 * k) / 702) * 100}%`,
								},
							]}
						/>
					))
				)}
			</Animated.View>
		</View>
	);
}

/** Escalado proporcional sobre 1080 px (PR #3, Mi UPC Nightly). */
function medidasNightly(ancho: number, letra: number) {
	const u = (n: number) => (n * ancho) / 1080;
	const f = (n: number) => u(n) * letra;
	const gris = { fontFamily: F.texto, color: '#45546C', textAlign: 'center' } as const;
	return StyleSheet.create({
		carne: {
			flexGrow: 1,
			minHeight: u(2012),
			paddingTop: u(1115),
			paddingBottom: u(105),
			justifyContent: 'flex-end',
		},
		reloj: {
			position: 'absolute',
			left: u(295),
			top: u(54),
			width: u(491),
			height: u(166),
			borderRadius: 8,
			backgroundColor: '#DBD9FF',
			alignItems: 'center',
			justifyContent: 'center',
		},
		hora: { fontFamily: F.texto, fontSize: f(96), color: '#000000' },
		dia: {
			position: 'absolute',
			left: u(30),
			top: u(238),
			width: u(1020),
			height: u(64),
			justifyContent: 'center',
		},
		fecha: { ...gris, fontSize: f(42) },
		circulo: {
			position: 'absolute',
			left: u(264),
			top: u(379),
			width: u(552),
			height: u(552),
			borderRadius: u(276),
			overflow: 'hidden',
			alignItems: 'center',
		},
		foto: { width: u(370), height: u(552) },
		sinFoto: { width: u(628), height: u(552) },
		tarjeta: {
			marginLeft: u(53),
			width: u(974),
			borderRadius: 12,
			backgroundColor: '#FFFFFF',
			paddingHorizontal: u(42),
			paddingVertical: u(52),
		},
		nombre: {
			fontFamily: F.titular,
			fontSize: f(105),
			lineHeight: f(118),
			paddingTop: f(10.5),
			marginBottom: -f(7),
			color: '#EB0029',
			textAlign: 'center',
		},
		etiqueta: { ...gris, fontSize: f(37), paddingTop: u(21) },
		valor: { ...gris, fontWeight: '700', fontSize: f(42), paddingTop: u(10) },
		carrera: { paddingTop: u(42) },
		campus: { ...gris, fontSize: f(42), paddingTop: u(13) },
	});
}

// Medidas tomadas de la TIU oficial en doce tamaños de pantalla (Mi UPC).
const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1, backgroundColor: C.fondo },
		barra: {
			flexDirection: 'row',
			alignItems: 'center',
			height: 61,
			borderBottomWidth: 1,
			borderColor: C.lineaTiu,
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
		titulo: {
			fontFamily: F.titular,
			fontSize: 19.8,
			lineHeight: 24,
			paddingTop: 3.5,
			color: C.fuerte,
		},
		aviso: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
		centro: { textAlign: 'center' },
		fondo: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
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
		aire: { flexGrow: 3 },
		aireAbajo: { flexGrow: 7 },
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
		nombre: {
			fontFamily: F.titular,
			fontSize: 39.7,
			lineHeight: 46.5,
			paddingTop: 3,
			color: C.rojo,
			textAlign: 'center',
			marginBottom: 4.1,
		},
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
		cielo: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
		paisaje: { position: 'absolute', width: '100%', height: '100%', resizeMode: 'stretch' },
		nube: { position: 'absolute', resizeMode: 'stretch' },
	})
);
