import { BlurView } from 'expo-blur';
import { useContext, useEffect, useState, type ComponentRef, type RefObject } from 'react';
import {
	Animated,
	PanResponder,
	Platform,
	Pressable,
	StyleSheet,
	useWindowDimensions,
	View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConNavidad } from '../navidad/ajuste';
import { NieveEnMenu } from '../navidad/NieveEnMenu';
import { ConAnimaciones, Entrada, frena, tramo } from './animacion';
import { Dibujo } from './Dibujo';
import { useBlanco } from './foco';
import { IconoMenu } from './IconoMenu';
import { L } from './letras';
import { enModos, useEstilos } from './tema';
import { T } from './Texto';

export type Seccion = 'Inicio' | 'Cursos' | 'Académico' | 'Servicios';
export const SECCIONES: Seccion[] = ['Inicio', 'Cursos', 'Académico', 'Servicios'];
const ULTIMA = SECCIONES.length - 1;

const ALTO = 70;
const RELLENO = 6;
/** Lo que ocupa el menú sobre la franja de gestos. El contenido pasa por detrás y deja este espacio al final. */
export const ESPACIO_MENU = ALTO + 14;
/** Antes de Android 12 el desenfoque es lento: la barra va casi opaca. */
const CRISTAL = Platform.OS !== 'android' || Number(Platform.Version) >= 31;

/** Lo que pasa por detrás del menú se pierde de a poco en el fondo. Va debajo de los avisos, para no opacarlos. */
export function Niebla() {
	const { s } = useEstilos(estilos);
	return <View style={s.niebla} />;
}

/** Menú flotante borroso: la pastilla viaja hasta la sección abierta o sigue al dedo. El TIU va aparte porque se abre a pantalla completa. */
export function Menu({
	seccion,
	detras,
	oculto,
	onSeccion,
	onTiu,
}: {
	seccion: Seccion;
	/** Lo que se ve desenfocado a través de la barra. */
	detras: RefObject<ComponentRef<typeof View> | null>;
	/** Se va hacia abajo cuando algo ocupa toda la pantalla. */
	oculto: boolean;
	onSeccion: (s: Seccion) => void;
	onTiu: () => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	const { bottom } = useSafeAreaInsets();
	const { width } = useWindowDimensions();
	const navidad = useContext(ConNavidad);
	const entrada = useContext(Entrada);
	const anima = useContext(ConAnimaciones);
	const blancoTiu = useBlanco('menu:TIU');
	const [fuera] = useState(() => new Animated.Value(oculto ? 1 : 0));
	useEffect(() => {
		const cambio = Animated.timing(fuera, {
			toValue: oculto ? 1 : 0,
			duration: anima ? 320 : 0,
			easing: frena,
			useNativeDriver: true,
		});
		cambio.start();
		return () => cambio.stop();
	}, [oculto, anima, fuera]);
	const angosto = width < 390;
	const margen = angosto ? 12 : 14,
		aire = angosto ? 8 : 10,
		cerrada = width < 370 ? 41 : angosto ? 44 : 50;
	const barra = Math.min(width - 2 * margen, 460) - ALTO - aire;
	const abierta = barra - 2 * RELLENO - 3 * cerrada;
	// En Android, `expo-blur` lee la intensidad antes de saber qué desenfocar y se queda con la de fábrica, muy suave: hay que cambiársela después.
	const [enlazado, setEnlazado] = useState(false);
	useEffect(() => {
		const cuadro = requestAnimationFrame(() => setEnlazado(true));
		return () => cancelAnimationFrame(cuadro);
	}, []);
	const elegida = SECCIONES.indexOf(seccion);
	const {
		delante,
		detras: cola,
		apuntada,
		arrastre,
	} = usePastilla(elegida, [barra, (width - barra - aire - ALTO) / 2], cerrada, (i) =>
		onSeccion(SECCIONES[i])
	);
	/** La cola llega después que la punta: entre las dos, la pastilla se estira como una gota. */
	const salto = Animated.subtract(delante, cola);
	const izquierda = Animated.add(
		RELLENO,
		Animated.multiply(
			cerrada,
			Animated.add(
				cola,
				salto.interpolate({ inputRange: [-ULTIMA, 0, 1], outputRange: [-ULTIMA, 0, 0] })
			)
		)
	);
	const estirada = salto.interpolate({
		inputRange: [-ULTIMA, 0, ULTIMA],
		outputRange: [abierta + ULTIMA * cerrada, abierta, abierta + ULTIMA * cerrada],
	});
	return (
		<Animated.View
			style={[
				s.menu,
				{ gap: aire, bottom: Math.max(bottom + 6, 14) },
				{
					opacity: entrada
						? tramo(entrada, 760, 420, [0, 1])
						: fuera.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
					transform: [
						{
							translateY: entrada
								? tramo(entrada, 760, 420, [70, 0])
								: fuera.interpolate({ inputRange: [0, 1], outputRange: [0, 130] }),
						},
					],
				},
			]}
			pointerEvents={oculto ? 'none' : 'box-none'}
			accessibilityElementsHidden={oculto}
			importantForAccessibility={oculto ? 'no-hide-descendants' : 'auto'}
		>
			<View style={[s.barra, { width: barra }]}>
				{CRISTAL && (
					<BlurView
						blurTarget={detras}
						blurMethod="dimezisBlurViewSdk31Plus"
						tint={modo === 'claro' ? 'light' : 'dark'}
						// La intensidad es el tinte; dividida entre el factor, cuánto desenfoca.
						intensity={enlazado ? 30 : 31}
						blurReductionFactor={0.6}
						style={s.cristal}
					/>
				)}
				<View style={s.tinte} />
				<View style={s.opciones} accessibilityRole="tablist" {...arrastre}>
					<Animated.View style={[s.pastilla, { left: izquierda, width: estirada }]} />
					{SECCIONES.map((nombre, i) => (
						<Opcion
							key={nombre}
							nombre={nombre}
							abierta={i === elegida}
							pintada={i === apuntada}
							// Cuánto le toca de la pastilla: 1 cuando está encima.
							cerca={delante.interpolate({
								inputRange: [i - 1, i, i + 1],
								outputRange: [0, 1, 0],
								extrapolate: 'clamp',
							})}
							anchos={[cerrada, abierta]}
							onPress={() => onSeccion(nombre)}
						/>
					))}
				</View>
				{navidad && <NieveEnMenu sobre="menu" ancho={barra} />}
			</View>
			<Pressable
				ref={blancoTiu}
				onPress={onTiu}
				style={({ pressed }) => [s.tiu, pressed && s.hundido]}
				accessibilityRole="button"
				accessibilityLabel="Abrir TIU"
			>
				<Dibujo n="tiu" tam={33} color={C.menu.sobreTiu} />
				<T l="chicoFuerte" color={C.menu.sobreTiu} maxFontSizeMultiplier={1}>
					TIU
				</T>
				{navidad && <NieveEnMenu sobre="tiu" ancho={ALTO} />}
			</Pressable>
		</Animated.View>
	);
}

/** Dónde va la pastilla: viaja a la sección elegida o sigue al dedo, y al soltarla abre la más cercana. */
function usePastilla(
	elegida: number,
	/** Ancho de la barra y dónde empieza en la pantalla. */
	[barra, izquierda]: [number, number],
	cerrada: number,
	onElegir: (i: number) => void
) {
	const anima = useContext(ConAnimaciones);
	const [delante] = useState(() => new Animated.Value(elegida));
	const [detras] = useState(() => new Animated.Value(elegida));
	/** La que está bajo el dedo; `null` si no se arrastra. */
	const [bajoElDedo, setBajoElDedo] = useState<number | null>(null);
	const arrastrando = bajoElDedo !== null;
	useEffect(() => {
		if (arrastrando) return;
		const ir = (valor: Animated.Value, duration: number) =>
			Animated.timing(valor, {
				toValue: elegida,
				duration: anima ? duration : 0,
				easing: frena,
				// Mueve anchos: el motor nativo no puede. Son pocas piezas y medio segundo.
				useNativeDriver: false,
			});
		const viaje = Animated.parallel([ir(delante, 420), ir(detras, 620)]);
		viaje.start();
		return () => viaje.stop();
	}, [elegida, arrastrando, anima, delante, detras]);

	const { panHandlers } = PanResponder.create({
		// Un toque sigue siendo un toque: solo es arrastre si el dedo se va de costado.
		onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
			Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy),
		onPanResponderMove: (_, { moveX }) => {
			const orilla = RELLENO + cerrada / 2;
			const parte = (moveX - izquierda - orilla) / (barra - 2 * orilla);
			const p = Math.min(1, Math.max(0, parte)) * ULTIMA;
			delante.setValue(p);
			detras.setValue(p);
			setBajoElDedo(Math.round(p));
		},
		onPanResponderRelease: () => {
			setBajoElDedo(null);
			if (bajoElDedo !== null) onElegir(bajoElDedo);
		},
		onPanResponderTerminate: () => setBajoElDedo(null),
	});
	return { delante, detras, apuntada: bajoElDedo ?? elegida, arrastre: panHandlers };
}

function Opcion({
	nombre,
	abierta,
	pintada,
	cerca,
	anchos,
	onPress,
}: {
	nombre: Seccion;
	abierta: boolean;
	pintada: boolean;
	cerca: Animated.AnimatedInterpolation<number>;
	anchos: [number, number];
	onPress: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const blanco = useBlanco(`menu:${nombre}`);
	return (
		<Animated.View
			ref={blanco}
			style={{ width: cerca.interpolate({ inputRange: [0, 1], outputRange: anchos }) }}
		>
			<Pressable
				onPress={onPress}
				// Se puede tocar en todo el alto de la barra, no solo sobre la pastilla.
				hitSlop={{ top: RELLENO + 1, bottom: RELLENO + 1 }}
				style={s.opcion}
				accessibilityRole="tab"
				accessibilityState={{ selected: abierta }}
				accessibilityLabel={nombre}
			>
				<IconoMenu n={nombre} pintado={pintada} tam={26} />
				<Animated.View
					style={{
						opacity: cerca.interpolate({
							inputRange: [0, 0.45, 1],
							outputRange: [0, 0, 1],
						}),
						overflow: 'hidden',
						maxWidth: cerca.interpolate({
							inputRange: [0, 1],
							outputRange: [0, anchos[1] - 34],
						}),
					}}
				>
					<T
						style={[s.nombre, anchos[1] < 126 && s.nombreChico]}
						color={C.menu.textoAbierta}
						numberOfLines={1}
						ellipsizeMode="clip"
						maxFontSizeMultiplier={1}
					>
						{nombre}
					</T>
				</Animated.View>
			</Pressable>
		</Animated.View>
	);
}

const estilos = enModos((C, modo) =>
	StyleSheet.create({
		menu: {
			position: 'absolute',
			left: 0,
			right: 0,
			flexDirection: 'row',
			justifyContent: 'center',
		},
		barra: { height: ALTO, borderRadius: ALTO / 2, boxShadow: C.menu.sombra },
		niebla: {
			position: 'absolute',
			left: 0,
			right: 0,
			bottom: 0,
			height: ALTO + 80,
			pointerEvents: 'none',
			backgroundImage: `linear-gradient(rgba(${C.menu.niebla}, 0), rgba(${C.menu.niebla}, 0.72))`,
		},
		cristal: { ...StyleSheet.absoluteFill, borderRadius: ALTO / 2, overflow: 'hidden' },
		tinte: {
			...StyleSheet.absoluteFill,
			borderRadius: ALTO / 2,
			borderWidth: modo === 'claro' ? 1.5 : 1,
			borderColor: C.menu.borde,
			backgroundColor: CRISTAL ? C.menu.fondo : C.menu.fondo.replace(/0\.\d+\)$/, '0.95)'),
		},
		opciones: { flex: 1, flexDirection: 'row', padding: RELLENO, alignItems: 'center' },
		opcion: {
			height: ALTO - 2 * RELLENO - 2,
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
		},
		pastilla: {
			position: 'absolute',
			top: RELLENO,
			bottom: RELLENO,
			borderRadius: ALTO / 2 - RELLENO,
			backgroundColor: C.menu.abierta,
		},
		nombre: { ...L.cuerpoFuerte, fontSize: 15.5, paddingLeft: 7, includeFontPadding: false },
		nombreChico: { fontSize: 14, paddingLeft: 5 },
		tiu: {
			width: ALTO,
			height: ALTO,
			borderRadius: ALTO / 2,
			alignItems: 'center',
			justifyContent: 'center',
			backgroundColor: C.menu.tiu,
			boxShadow: C.menu.sombra,
			...(modo === 'negro' && { borderWidth: 1, borderColor: C.menu.borde }),
		},
		hundido: { transform: [{ scale: 0.94 }] },
	})
);
