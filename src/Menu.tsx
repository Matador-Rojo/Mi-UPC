import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { enModos, F, useEstilos } from './estilo';
import { Icono, type NombreIcono } from './Icono';

export type Seccion = 'Inicio' | 'Cursos' | 'Académico' | 'Servicios';
const OPCIONES: { nombre: Seccion | 'TIU'; icono?: NombreIcono }[] = [
	{ nombre: 'Inicio', icono: 'house' },
	{ nombre: 'Cursos', icono: 'books' },
	{ nombre: 'TIU' },
	{ nombre: 'Académico', icono: 'graduation-cap' },
	{ nombre: 'Servicios', icono: 'squares-four' },
];
const MUESCA = require('../assets/menu/muesca.png');
const MUESCA_LINEA = require('../assets/menu/muesca-linea.png');

/** Alto de la barra, sin la franja de gestos del teléfono. El contenido debe dejar este espacio. */
export const ALTO_MENU = 76;
/** Cuánto asoma el carné por encima de la barra. */
const ASOMA = 36;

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
	return (
		<View
			style={[s.menu, { bottom: -bottom, height: ASOMA + ALTO_MENU + bottom }]}
			pointerEvents="box-none"
		>
			<View style={StyleSheet.absoluteFill} pointerEvents="none">
				<Carne />
				{/* La barra va encima del carné: la muesca hace de bolsillo. */}
				<View style={s.borde}>
					<View style={s.lado} />
					<View>
						<Image source={MUESCA} style={s.muesca} tintColor={C.tarjeta} />
						<Image
							source={MUESCA_LINEA}
							style={[s.muesca, s.encima]}
							tintColor={C.linea}
						/>
					</View>
					<View style={s.lado} />
				</View>
				<View style={s.fondo} />
			</View>
			<View style={s.opciones} accessibilityRole="tablist" pointerEvents="box-none">
				{OPCIONES.map(({ nombre, icono }) => {
					if (nombre === 'TIU' || !icono)
						return (
							<Pressable
								key={nombre}
								onPress={onTiu}
								style={({ pressed }) => [s.tiu, pressed && s.presionado]}
								accessibilityRole="button"
								accessibilityLabel="Abrir TIU"
							>
								<Text
									style={[s.texto, s.textoTiu]}
									numberOfLines={1}
									maxFontSizeMultiplier={1}
								>
									TIU
								</Text>
							</Pressable>
						);
					const activa = nombre === seccion;
					const color = activa ? C.rojo : C.suave;
					return (
						<Pressable
							key={nombre}
							onPress={() => onSeccion(nombre)}
							style={s.opcion}
							accessibilityRole="tab"
							accessibilityState={{ selected: activa }}
							accessibilityLabel={nombre}
						>
							{activa && <View style={s.marca} />}
							<Icono n={icono} tam={26} color={color} relleno={activa} />
							<Text
								style={[s.texto, { color }]}
								numberOfLines={1}
								adjustsFontSizeToFit
								maxFontSizeMultiplier={1}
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

/** El TIU asoma como un carné guardado en un bolsillo. Sus colores son los mismos en los dos modos, salvo la cinta. */
function Carne() {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.carne}>
			<View style={s.cinta}>
				<Image
					source={require('../assets/logo-upc.png')}
					style={s.logo}
					tintColor="#FFFFFF"
				/>
			</View>
			<View style={s.foto} />
			<View style={s.nombre} />
			<View style={s.dato} />
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		menu: { position: 'absolute', left: 0, right: 0 },
		borde: { flexDirection: 'row', marginTop: ASOMA, height: 24 },
		lado: {
			flex: 1,
			height: 24,
			borderTopWidth: 1,
			borderColor: C.linea,
			backgroundColor: C.tarjeta,
		},
		muesca: { width: 88, height: 24 },
		encima: { position: 'absolute' },
		fondo: { flex: 1, backgroundColor: C.tarjeta },
		opciones: { flexDirection: 'row', height: ASOMA + ALTO_MENU, alignItems: 'flex-end' },
		opcion: {
			flex: 1,
			height: ALTO_MENU,
			alignItems: 'center',
			paddingTop: 14,
			paddingHorizontal: 2,
			gap: 6,
		},
		marca: {
			position: 'absolute',
			top: 0,
			width: 32,
			height: 4,
			borderRadius: 2,
			backgroundColor: C.rojo,
		},
		tiu: { width: 88, height: ASOMA + ALTO_MENU, alignItems: 'center' },
		presionado: { opacity: 0.6 },
		texto: {
			fontFamily: F.editorial,
			fontSize: 12,
			lineHeight: 16,
			fontWeight: '600',
			includeFontPadding: false,
		},
		textoTiu: { color: C.texto, marginTop: ASOMA + 46 },
		carne: {
			position: 'absolute',
			top: 0,
			alignSelf: 'center',
			width: 54,
			height: 70,
			borderRadius: 8,
			borderWidth: 1,
			borderColor: C.bordeCarne,
			backgroundColor: '#FFFFFF',
			overflow: 'hidden',
			alignItems: 'center',
		},
		cinta: {
			alignSelf: 'stretch',
			height: 15,
			backgroundColor: C.boton,
			alignItems: 'center',
			justifyContent: 'center',
		},
		logo: { width: 11, height: 11 },
		foto: {
			width: 20,
			height: 20,
			borderRadius: 10,
			marginTop: 5,
			backgroundColor: '#DBD9FF',
		},
		nombre: {
			width: 30,
			height: 3,
			borderRadius: 2,
			marginTop: 4,
			backgroundColor: '#E50A17',
		},
		dato: { width: 20, height: 3, borderRadius: 2, marginTop: 3, backgroundColor: '#C9CFDF' },
	})
);
