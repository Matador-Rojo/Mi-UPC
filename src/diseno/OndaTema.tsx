import { useEffect, useState } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { suave } from './animacion';

export type Onda = { x: number; y: number; color: string };

/** Al cambiar de tema, el color nuevo se abre desde el dedo. Con la pantalla cubierta se cambia el tema y el color se va. */
export function OndaTema({
	onda: { x, y, color },
	onCubre,
	onFin,
}: {
	onda: Onda;
	onCubre: () => void;
	onFin: () => void;
}) {
	const { width, height } = useWindowDimensions();
	const radio = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 40;
	const [abre] = useState(() => new Animated.Value(0));
	const [seVa] = useState(() => new Animated.Value(1));
	useEffect(() => {
		Animated.timing(abre, {
			toValue: 1,
			duration: 560,
			easing: suave,
			useNativeDriver: true,
		}).start(({ finished }) => {
			if (!finished) return;
			onCubre();
			Animated.timing(seVa, {
				toValue: 0,
				delay: 90, // Lo que tarda en dibujarse el tema nuevo por debajo.
				duration: 280,
				useNativeDriver: true,
			}).start(() => onFin());
		});
		// Una onda dura lo que dura: si las funciones cambian a mitad, no empieza de nuevo.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [abre, seVa]);
	return (
		<View style={[StyleSheet.absoluteFill, { overflow: 'hidden', pointerEvents: 'none' }]}>
			<Animated.View
				style={{
					position: 'absolute',
					left: x - radio,
					top: y - radio,
					width: 2 * radio,
					height: 2 * radio,
					borderRadius: radio,
					backgroundColor: color,
					opacity: seVa,
					transform: [
						{ scale: abre.interpolate({ inputRange: [0, 1], outputRange: [0.01, 1] }) },
					],
				}}
			/>
		</View>
	);
}
