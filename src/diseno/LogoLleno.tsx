import { Animated, StyleSheet, View } from 'react-native';
import { Dibujo } from './Dibujo';

/** El logo pálido y, encima, el mismo logo lleno hasta `lleno`, de 0 a 1. */
export function LogoLleno({
	tam,
	lleno,
	color,
}: {
	tam: number;
	lleno: Animated.AnimatedInterpolation<number>;
	color: string;
}) {
	const sube = (de: number) =>
		lleno.interpolate({ inputRange: [0, 1], outputRange: [de, 0], extrapolate: 'clamp' });
	return (
		<View style={{ width: tam, height: tam }}>
			<Dibujo n="logo" tam={tam} color={color} style={s.palido} />
			{/* La ventana sube y el logo baja lo mismo: se queda quieto y solo se descubre. */}
			<Animated.View style={[s.ventana, { transform: [{ translateY: sube(tam) }] }]}>
				<Animated.View style={{ transform: [{ translateY: sube(-tam) }] }}>
					<Dibujo n="logo" tam={tam} color={color} />
				</Animated.View>
			</Animated.View>
		</View>
	);
}

const s = StyleSheet.create({
	palido: { opacity: 0.3 },
	ventana: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
});
