import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions } from 'react-native';
import { useColores } from '../diseno/tema';
import { ALTO_FRANJA, LADO_FRANJA } from './Franja';

const DURA = 420;
/** El aviso de abajo se estira hasta cubrir la pantalla y se disuelve: lo que se abrió ya está detrás. */
export function Crece({ abajo, onFin }: { abajo: number; onFin: () => void }) {
	const { C } = useColores();
	const { width, height } = useWindowDimensions();
	const [paso] = useState(() => new Animated.Value(0));
	useEffect(() => {
		const crece = Animated.timing(paso, {
			toValue: 1,
			duration: DURA,
			easing: Easing.out(Easing.cubic),
			useNativeDriver: true,
		});
		crece.start(({ finished }) => finished && onFin());
		return () => crece.stop();
		// Corre una sola vez, al aparecer.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);
	const ancho = width - LADO_FRANJA * 2;
	/** Del centro del aviso al centro de la pantalla. */
	const sube = -(height / 2 - abajo - ALTO_FRANJA / 2);
	const de = (a: number, b: number, fin = 0.65) =>
		paso.interpolate({ inputRange: [0, fin], outputRange: [a, b], extrapolate: 'clamp' });
	return (
		<Animated.View
			style={[
				s.hoja,
				{
					bottom: abajo,
					backgroundColor: C.destacado,
					opacity: paso.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1, 0] }),
					transform: [
						{ translateY: de(0, sube) },
						{ scaleX: de(1, width / ancho) },
						{ scaleY: de(1, (height * 1.12) / ALTO_FRANJA) },
					],
				},
			]}
		/>
	);
}

const s = StyleSheet.create({
	hoja: {
		position: 'absolute',
		left: LADO_FRANJA,
		right: LADO_FRANJA,
		height: ALTO_FRANJA,
		borderRadius: 34,
		pointerEvents: 'none',
	},
});
