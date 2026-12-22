import { BlurView } from 'expo-blur';
import { useContext, useEffect, useState, type ComponentRef, type RefObject } from 'react';
import { Animated, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConNavidad } from '../navidad/ajuste';
import { NieveEnMenu } from '../navidad/NieveEnMenu';
import { ConAnimaciones, Entrada, frena, rebote, tramo } from './animacion';
import { Dibujo } from './Dibujo';
import { Icono, type NombreIcono } from './Icono';
import { L } from './letras';
import { enModos, useEstilos } from './tema';
import { T } from './Texto';

export type Seccion = 'Inicio' | 'Cursos' | 'Académico' | 'Servicios';
export const SECCIONES: { nombre: Seccion; icono: NombreIcono }[] = [
	{ nombre: 'Inicio', icono: 'house' },
	{ nombre: 'Cursos', icono: 'books' },
	{ nombre: 'Académico', icono: 'graduation-cap' },
	{ nombre: 'Servicios', icono: 'squares-four' },
];

const ALTO = 70;
const RELLENO = 6;
/** Lo que ocupa el menú sobre la franja de gestos. El contenido pasa por detrás y deja este espacio al final. */
export const ESPACIO_MENU = ALTO + 14;
/** Antes de Android 12 el desenfoque es lento: la barra va casi opaca. */
const CRISTAL = Platform.OS !== 'android' || Number(Platform.Version) >= 31;

/** Menú flotante de cristal: la sección abierta se estira con su nombre. El TIU va aparte porque se abre a pantalla completa. */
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
				{CRISTAL && modo !== 'negro' && (
					<BlurView
						blurTarget={detras}
						blurMethod="dimezisBlurViewSdk31Plus"
						tint={modo === 'claro' ? 'light' : 'dark'}
						intensity={30}
						blurReductionFactor={1.6}
						style={s.cristal}
					/>
				)}
				<View style={s.tinte} />
				<View style={s.opciones} accessibilityRole="tablist">
					{SECCIONES.map(({ nombre, icono }) => (
						<Opcion
							key={nombre}
							nombre={nombre}
							icono={icono}
							abierta={nombre === seccion}
							anchos={[cerrada, abierta]}
							onPress={() => onSeccion(nombre)}
						/>
					))}
				</View>
				{navidad && <NieveEnMenu sobre="menu" ancho={barra} />}
			</View>
			<Pressable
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

function Opcion({
	nombre,
	icono,
	abierta,
	anchos,
	onPress,
}: {
	nombre: Seccion;
	icono: NombreIcono;
	abierta: boolean;
	anchos: [number, number];
	onPress: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const anima = useContext(ConAnimaciones);
	const [avance] = useState(() => new Animated.Value(abierta ? 1 : 0));
	useEffect(() => {
		// El ancho no lo puede mover el motor nativo; son cuatro piezas chicas y medio segundo.
		const cambio = Animated.timing(avance, {
			toValue: abierta ? 1 : 0,
			duration: anima ? 560 : 0,
			easing: rebote,
			useNativeDriver: false,
		});
		cambio.start();
		return () => cambio.stop();
	}, [abierta, anima, avance]);
	return (
		<Animated.View
			style={{ width: avance.interpolate({ inputRange: [0, 1], outputRange: anchos }) }}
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
				<Animated.View style={[s.pastilla, { opacity: avance }]} />
				<Icono
					n={icono}
					tam={abierta ? 25 : 26}
					color={abierta ? C.menu.iconoAbierta : C.menu.icono}
					relleno={abierta}
				/>
				<Animated.View
					style={{
						opacity: avance,
						overflow: 'hidden',
						maxWidth: avance.interpolate({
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
			...StyleSheet.absoluteFill,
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
