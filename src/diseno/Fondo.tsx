import { Image, StyleSheet } from 'react-native';
import { useColores } from './tema';

// Los degradados aprobados, ya dibujados. Negro no lleva: es negro puro.
const FONDOS = {
	portada: {
		claro: require('../../assets/fondos/portada-claro.webp'),
		rojo: require('../../assets/fondos/portada-rojo.webp'),
		oscuro: require('../../assets/fondos/portada-oscuro.webp'),
		negro: null,
	},
	dentro: {
		claro: require('../../assets/fondos/dentro-claro.webp'),
		rojo: require('../../assets/fondos/dentro-rojo.webp'),
		oscuro: require('../../assets/fondos/dentro-oscuro.webp'),
		negro: null,
	},
};

/** Degradado de borde a borde: el fuerte antes de entrar y el suave dentro de la app. */
export function Fondo({ de, onListo }: { de: keyof typeof FONDOS; onListo?: () => void }) {
	const { modo } = useColores();
	const imagen = FONDOS[de][modo];
	if (!imagen) return null;
	return (
		<Image
			source={imagen}
			resizeMode="stretch"
			fadeDuration={0}
			onLoad={onListo}
			accessible={false}
			style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
		/>
	);
}
