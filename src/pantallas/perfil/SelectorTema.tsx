import { Pressable, StyleSheet, View } from 'react-native';
import { enModos, TEMAS, useEstilos, type Tema } from '../../diseno/tema';
import { T } from '../../diseno/Texto';

/** Cada muestra enseña el fondo del tema; la de Sistema, los dos entre los que cambia. */
const MUESTRAS: Record<Tema, string[]> = {
	claro: ['#FFFFFF'],
	rojo: ['#BE1030'],
	oscuro: ['#172058'],
	negro: ['#000000'],
	sistema: ['#FFFFFF', '#172058'],
};

export function SelectorTema({
	tema,
	onTema,
}: {
	tema: Tema;
	onTema: (t: Tema, desde: { x: number; y: number }) => void;
}) {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.temas} accessibilityRole="radiogroup" accessibilityLabel="Tema">
			{TEMAS.map(([id, nombre]) => (
				<Pressable
					key={id}
					onPress={({ nativeEvent: { pageX: x, pageY: y } }) => onTema(id, { x, y })}
					style={({ pressed }) => [s.tema, pressed && s.presionado]}
					accessibilityRole="radio"
					accessibilityLabel={nombre}
					accessibilityState={{ checked: id === tema }}
				>
					<View style={[s.aro, id === tema && s.aroElegido]}>
						<View style={s.muestra}>
							{MUESTRAS[id].map((color) => (
								<View key={color} style={{ flex: 1, backgroundColor: color }} />
							))}
						</View>
					</View>
					<T l="chicoFuerte" maxFontSizeMultiplier={1.15}>
						{nombre}
					</T>
				</Pressable>
			))}
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		presionado: { opacity: 0.65 },
		temas: { flexDirection: 'row', marginHorizontal: -6 },
		tema: { flex: 1, alignItems: 'center', gap: 7 },
		aro: { padding: 5, borderRadius: 28, borderWidth: 2.5, borderColor: 'transparent' },
		aroElegido: { borderColor: C.texto },
		muestra: {
			flexDirection: 'row',
			width: 42,
			height: 42,
			borderRadius: 21,
			borderWidth: 1,
			borderColor: C.linea,
			overflow: 'hidden',
		},
	})
);
