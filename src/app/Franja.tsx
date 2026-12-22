import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ESPACIO_MENU } from '../diseno/Menu';
import { enModos, useEstilos } from '../diseno/tema';
import { T } from '../diseno/Texto';

export type Mensaje = { texto: string; acciones: { texto: string; onPress: () => void }[] };

/** Un mensaje a la vez, encima del menú. */
export function Franja({ texto, acciones }: Mensaje) {
	const { s } = useEstilos(estilos);
	const { bottom } = useSafeAreaInsets();
	return (
		<View
			style={[s.franja, { bottom: Math.max(bottom + 6, 14) + ESPACIO_MENU - 4 }]}
			accessibilityLiveRegion="polite"
		>
			<T l="detalle" c="sobreElegido" style={s.todo}>
				{texto}
			</T>
			{acciones.map((a) => (
				<Pressable
					key={a.texto}
					onPress={a.onPress}
					hitSlop={{ top: 4, bottom: 4 }}
					style={s.accion}
					accessibilityRole="button"
				>
					<T l="detalleFuerte" c="sobreElegido">
						{a.texto}
					</T>
				</Pressable>
			))}
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		franja: {
			position: 'absolute',
			left: 14,
			right: 14,
			flexDirection: 'row',
			alignItems: 'center',
			minHeight: 50,
			paddingLeft: 18,
			paddingRight: 6,
			paddingVertical: 4,
			borderRadius: 25,
			backgroundColor: C.elegido,
		},
		accion: { minHeight: 40, paddingHorizontal: 12, justifyContent: 'center' },
	})
);
