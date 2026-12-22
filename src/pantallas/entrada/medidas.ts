import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type Colores, type ModoColor } from '../../diseno/tema';

/** Dónde queda cada logo de la portada. La animación de entrada los lleva hasta ahí. */
export function useMedidas() {
	const { width, height } = useWindowDimensions();
	const { top } = useSafeAreaInsets();
	return {
		width,
		height,
		/** Logo con que abre la app, en el centro. */
		centro: { lado: 140, x: width / 2, y: height / 2 },
		esquina: { lado: 46, izquierda: 24, arriba: top + 22 },
		/** Logo grande de fondo, a la derecha: sale un poco de la pantalla. */
		grande: { lado: width * 1.19, izquierda: width * 0.272, arriba: top + 14 },
	};
}

export const colorLogo = (C: Colores, modo: ModoColor) =>
	modo === 'rojo' || modo === 'negro' ? '#FFFFFF' : C.rojo;
