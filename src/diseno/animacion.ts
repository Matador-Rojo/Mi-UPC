import { createContext, useContext, useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';

/** Apagadas desde Perfil o desde los ajustes del teléfono: todo aparece ya en su sitio. */
export const ConAnimaciones = createContext(true);
/** El reloj de la entrada de la app, en milisegundos; `null` cuando ya terminó. */
export const Entrada = createContext<Animated.Value | null>(null);

/** De qué lado llega la sección que se abre: 1 derecha, -1 izquierda y 0 desde abajo. */
export const Sentido = createContext(0);

export const frena = (u: number) => 1 - Math.pow(1 - u, 3.4);
/** Se pasa un poco y vuelve. */
export const rebote = (u: number) => (u >= 1 ? 1 : 1 - Math.exp(-6.5 * u) * Math.cos(9 * u));
export const suave = Easing.inOut(Easing.cubic);
const PASOS = Array.from({ length: 25 }, (_, i) => i / 24);
/** De `de` a `a` durante `dura` ms desde `desde`. Va muestreado: el motor nativo no acepta curvas dentro de `interpolate`. */
export const tramo = (
	reloj: Animated.Value,
	desde: number,
	dura: number,
	[de, a]: [number, number],
	curva = frena
) =>
	reloj.interpolate({
		inputRange: PASOS.map((u) => desde + dura * u),
		outputRange: PASOS.map((u) => de + (a - de) * curva(u)),
		extrapolate: 'clamp',
	});

const FIN = 1100;
/** El reloj con que aparece una pantalla: el de la entrada, si todavía corre, o uno propio. `enEntrada` es cuándo le toca dentro de la entrada. */
export function useReloj(enEntrada: number) {
	const entrada = useContext(Entrada);
	const anima = useContext(ConAnimaciones);
	const [{ reloj, desde, propio }] = useState(() =>
		entrada
			? { reloj: entrada, desde: enEntrada, propio: false }
			: { reloj: new Animated.Value(anima ? 0 : FIN), desde: 0, propio: anima }
	);
	useEffect(() => {
		if (!propio) return;
		const animacion = Animated.timing(reloj, {
			toValue: FIN,
			duration: FIN,
			easing: Easing.linear,
			useNativeDriver: true,
		});
		animacion.start();
		return () => animacion.stop();
	}, [propio, reloj]);
	return { reloj, desde };
}
