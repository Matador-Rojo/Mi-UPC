import { useContext, type ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConNavidad } from '../navidad/ajuste';
import { Nieve } from '../navidad/Nieve';
import { Entrada, suave, tramo } from './animacion';
import { Fondo } from './Fondo';
import { useColores } from './tema';

/** Fondo de borde a borde y, encima, la pantalla sin tapar la barra de estado. */
export function Lienzo({
	de = 'dentro',
	children,
}: {
	de?: 'portada' | 'dentro';
	children: ReactNode;
}) {
	const { C } = useColores();
	const { top } = useSafeAreaInsets();
	const navidad = useContext(ConNavidad);
	const entrada = useContext(Entrada);
	return (
		<View style={{ flex: 1, backgroundColor: C.fondo }}>
			{/* La app abre en un color liso, el de Android, y el degradado llega mientras el logo se mueve. */}
			<Animated.View
				style={[
					StyleSheet.absoluteFill,
					entrada && { opacity: tramo(entrada, 200, 620, [0, 1], suave) },
				]}
			>
				<Fondo de={de} />
			</Animated.View>
			{navidad && (
				// Durante la entrada solo se ve el logo: la nieve empieza cuando la pantalla ya está puesta.
				<Animated.View
					style={[
						StyleSheet.absoluteFill,
						{ pointerEvents: 'none' },
						entrada && { opacity: tramo(entrada, 1300, 400, [0, 1]) },
					]}
				>
					<Nieve />
				</Animated.View>
			)}
			<View style={{ flex: 1, paddingTop: top }}>{children}</View>
		</View>
	);
}
