import { Children, isValidElement, useContext, type ReactNode } from 'react';
import { Animated } from 'react-native';
import { Sentido, tramo, useReloj } from './animacion';

/** Separación entre los bloques de una pantalla. */
export const SEPARACION = 28;
const PASO = 36;

/** Los bloques de una pantalla llegan uno tras otro. */
export function Cascada({
	espera = 0,
	quietos = 0,
	deLado,
	children,
}: {
	espera?: number;
	/** Cuántos bloques del principio no se mueven porque traen su propia animación. */
	quietos?: number;
	/** Llegan desde el lado de la sección que se abre, no desde abajo. */
	deLado?: boolean;
	children: ReactNode;
}) {
	const { reloj, desde } = useReloj(690);
	const sentido = useContext(Sentido);
	// Dentro de la entrada de la app siempre suben.
	const lado = deLado && desde === 0 ? sentido * 190 : 0;
	return Children.toArray(children).map((bloque, i) => {
		const clave = isValidElement(bloque) ? bloque.key : i;
		if (i < quietos) return <Animated.View key={clave}>{bloque}</Animated.View>;
		const inicio = desde + espera + Math.min(i, 8) * PASO;
		return (
			<Animated.View
				key={clave}
				style={{
					gap: SEPARACION,
					opacity: tramo(reloj, inicio, 260, [0, 1]),
					transform: [
						{ translateX: tramo(reloj, inicio, 520, [lado, 0]) },
						{ translateY: tramo(reloj, inicio, 460, [lado ? 0 : 34, 0]) },
					],
				}}
			>
				{bloque}
			</Animated.View>
		);
	});
}
