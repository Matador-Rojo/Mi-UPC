import { useEffect, useState } from 'react';
import {
	Animated,
	Image,
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { enModos, F, useEstilos } from './estilo';

export type Seccion = 'Inicio' | 'Cursos' | 'Académico' | 'Perfil';

// Íconos blancos: cada uno toma su color con `tintColor`.
const OPCIONES = [
	{ nombre: 'Inicio', icono: require('../assets/menu/inicio.png') },
	{ nombre: 'Cursos', icono: require('../assets/menu/cursos.png') },
	{ nombre: 'TIU', icono: require('../assets/menu/tiu.png') },
	{ nombre: 'Académico', icono: require('../assets/menu/academico.png') },
	{ nombre: 'Perfil', icono: require('../assets/menu/perfil.png') },
] as const;
const CURVA = require('../assets/menu/curva.png');
const CURVA_LINEA = require('../assets/menu/curva-linea.png');

/** Alto de la parte recta, sin la franja de gestos del teléfono. El contenido debe dejar este espacio. */
export const ALTO_MENU = 62;
/** Cuánto sube la curva del centro por encima de la parte recta. */
const ALTO_CURVA = 30;
const ANCHO_PILDORA = 54;

/** Menú de abajo. El TIU no es una sección: se abre a pantalla completa. */
export function Menu({
	seccion,
	onSeccion,
	onTiu,
}: {
	seccion: Seccion;
	onSeccion: (s: Seccion) => void;
	onTiu: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const { bottom } = useSafeAreaInsets();
	const { width } = useWindowDimensions();
	const x =
		(OPCIONES.findIndex((o) => o.nombre === seccion) + 0.5) * (width / OPCIONES.length) -
		ANCHO_PILDORA / 2;
	const [pildora] = useState(() => new Animated.Value(x));
	useEffect(() => {
		Animated.spring(pildora, {
			toValue: x,
			useNativeDriver: true,
			speed: 16,
			bounciness: 7,
		}).start();
	}, [pildora, x]);

	return (
		<View
			style={[s.menu, { bottom: -bottom, height: ALTO_CURVA + ALTO_MENU + bottom }]}
			pointerEvents="box-none"
		>
			<View style={StyleSheet.absoluteFill} pointerEvents="none">
				<View style={s.borde}>
					<View style={s.lado} />
					<View>
						<Image source={CURVA} style={s.curva} tintColor={C.tarjeta} />
						<Image
							source={CURVA_LINEA}
							style={[s.curva, s.encima]}
							tintColor={C.linea}
						/>
					</View>
					<View style={s.lado} />
				</View>
				<View style={s.fondo} />
			</View>
			<Animated.View
				style={[s.pildora, { transform: [{ translateX: pildora }] }]}
				pointerEvents="none"
			/>
			<View style={s.opciones} accessibilityRole="tablist" pointerEvents="box-none">
				{OPCIONES.map(({ nombre, icono }) => {
					if (nombre === 'TIU') {
						return (
							<Pressable
								key={nombre}
								onPress={onTiu}
								style={s.centro}
								accessibilityRole="button"
								accessibilityLabel="Abrir TIU"
							>
								{({ pressed }) => (
									<>
										<View style={[s.circulo, pressed && s.presionado]}>
											<Image
												source={icono}
												style={s.iconoCentro}
												tintColor={C.sobreBoton}
											/>
										</View>
										<Text
											style={s.texto}
											numberOfLines={1}
											maxFontSizeMultiplier={1.15}
										>
											{nombre}
										</Text>
									</>
								)}
							</Pressable>
						);
					}
					const activa = nombre === seccion;
					return (
						<Pressable
							key={nombre}
							onPress={() => onSeccion(nombre)}
							style={s.opcion}
							accessibilityRole="tab"
							accessibilityState={{ selected: activa }}
						>
							<Image
								source={icono}
								style={s.icono}
								tintColor={activa ? C.rojo : C.suave}
							/>
							<Text
								style={[s.texto, activa && s.activa]}
								numberOfLines={1}
								maxFontSizeMultiplier={1.15}
							>
								{nombre}
							</Text>
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		menu: { position: 'absolute', left: 0, right: 0 },
		borde: { flexDirection: 'row', alignItems: 'flex-end' },
		lado: { flex: 1, height: 1, backgroundColor: C.linea },
		// 1 punto más alta que ALTO_CURVA: la línea queda a la misma altura que la de los lados.
		curva: { width: 132, height: ALTO_CURVA + 1 },
		encima: { position: 'absolute' },
		fondo: { flex: 1, backgroundColor: C.tarjeta },
		pildora: {
			position: 'absolute',
			left: 0,
			top: ALTO_CURVA + 7,
			width: ANCHO_PILDORA,
			height: 32,
			borderRadius: 16,
			backgroundColor: C.pildora,
		},
		opciones: { flexDirection: 'row', height: ALTO_CURVA + ALTO_MENU, alignItems: 'flex-end' },
		opcion: { flex: 1, height: ALTO_MENU, alignItems: 'center', paddingTop: 11 },
		icono: { width: 24, height: 24, marginBottom: 6 },
		texto: {
			fontFamily: F.editorial,
			fontSize: 11.5,
			lineHeight: 15,
			fontWeight: '600',
			color: C.suave,
			includeFontPadding: false,
		},
		activa: { color: C.rojo, fontWeight: '700' },
		centro: {
			flex: 1,
			height: ALTO_CURVA + ALTO_MENU,
			alignItems: 'center',
			justifyContent: 'space-between',
			paddingTop: 6,
			paddingBottom: 6,
		},
		circulo: {
			width: 58,
			height: 58,
			borderRadius: 29,
			backgroundColor: C.boton,
			alignItems: 'center',
			justifyContent: 'center',
		},
		presionado: { transform: [{ scale: 0.93 }] },
		iconoCentro: { width: 29, height: 29 },
	})
);
