import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Dibujo } from '../../diseno/Dibujo';

/** El basurero. `tapa` va de 0, cerrada, a 1, abierta. */
export function Cubo({
	tapa,
	color,
}: {
	tapa: Animated.AnimatedInterpolation<number>;
	color: string;
}) {
	const translateY = tapa.interpolate({ inputRange: [0, 1], outputRange: [0, -2.5] });
	const rotate = tapa.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '26deg'] });
	return (
		<View>
			<Dibujo n="basurero" tam={26} color={color} />
			<Animated.View style={[s.tapa, { transform: [{ translateY }, { rotate }] }]}>
				<Dibujo n="basurero-tapa" tam={26} color={color} />
			</Animated.View>
		</View>
	);
}

/** Cuánto se llenó el aro, de 0 a 1 y por pasos, para no dibujar en cada cuadro. Llega a 1 solo cuando de verdad se borra. */
export function useParte(valor: Animated.Value, tope: number) {
	const [parte, setParte] = useState(0);
	useEffect(() => {
		const oido = valor.addListener(({ value }) =>
			setParte(Math.floor(Math.min(1, Math.abs(value) / tope) * 24) / 24)
		);
		return () => valor.removeListener(oido);
	}, [valor, tope]);
	return parte;
}

const s = StyleSheet.create({
	// Gira sobre su punta derecha, como una bisagra.
	tapa: { position: 'absolute', transformOrigin: ['84%', '30%', 0] },
});
