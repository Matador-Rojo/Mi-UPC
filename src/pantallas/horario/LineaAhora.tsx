import { StyleSheet, View } from 'react-native';
import { enModos, useEstilos } from '../../diseno/tema';

/** Por dónde va el día. */
export function LineaAhora({ arriba, izquierda = -5 }: { arriba: number; izquierda?: number }) {
	const { s } = useEstilos(estilos);
	return (
		<View style={[s.linea, { top: arriba - 5, left: izquierda }]}>
			<View style={s.punto} />
			<View style={s.raya} />
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		linea: {
			position: 'absolute',
			right: 0,
			flexDirection: 'row',
			alignItems: 'center',
			pointerEvents: 'none',
		},
		punto: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.boton },
		raya: { flex: 1, height: 2, backgroundColor: C.boton },
	})
);
