import { useContext, useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ConAnimaciones } from '../diseno/animacion';
import { Dibujo } from '../diseno/Dibujo';
import { useColores } from '../diseno/tema';

const COPOS = 26;
/** Cuántas veces se repite la caída antes de volver a empezar; cada copo cae a una velocidad entera para que no salte. */
const CICLO = 60_000;
/** Un número fijo entre 0 y 1 para cada copo: así la nieve es siempre la misma y no salta al redibujar. */
const azar = (i: number, k: number) => {
	const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
	return x - Math.floor(x);
};

/** Nieve que cae detrás del contenido. Con las animaciones apagadas se queda quieta. */
export function Nieve() {
	const { modo } = useColores();
	const { width, height } = useWindowDimensions();
	const anima = useContext(ConAnimaciones);
	const [reloj] = useState(() => new Animated.Value(0));
	useEffect(() => {
		if (!anima) return;
		const caida = Animated.loop(
			Animated.timing(reloj, {
				toValue: 1,
				duration: CICLO,
				easing: Easing.linear,
				useNativeDriver: true,
			})
		);
		caida.start();
		return () => caida.stop();
	}, [anima, reloj]);
	const color = modo === 'claro' ? '#7684E6' : '#FFFFFF';
	const recorrido = height + 60;
	return (
		<View style={[StyleSheet.absoluteFill, { overflow: 'hidden', pointerEvents: 'none' }]}>
			{Array.from({ length: COPOS }, (_, i) => {
				const cerca = azar(i, 1),
					tam = 5 + cerca * 12,
					vueltas = 2 + Math.round(cerca * 2),
					inicio = azar(i, 2);
				// Cada vuelta termina abajo y sigue arriba: dos puntos juntos hacen el salto, fuera de la pantalla.
				const tiempos: number[] = [0],
					alturas: number[] = [inicio * recorrido - 40];
				for (let v = 0; v < vueltas; v++) {
					const corte = (v + 1 - inicio) / vueltas;
					tiempos.push(corte, corte + 1e-5);
					alturas.push(recorrido - 40, -40);
				}
				tiempos.push(1 + 2e-5);
				alturas.push(inicio * recorrido - 40);
				return (
					<Animated.View
						key={i}
						style={{
							position: 'absolute',
							left: azar(i, 3) * (width + 20) - 10,
							opacity: modo === 'claro' ? 0.2 + cerca * 0.26 : 0.22 + cerca * 0.34,
							transform: [
								{
									translateY: reloj.interpolate({
										inputRange: tiempos,
										outputRange: alturas,
									}),
								},
								{ rotate: `${i * 30}deg` },
							],
						}}
					>
						{tam > 11 ? (
							<Dibujo n="copo" color={color} tam={tam + 4} />
						) : (
							<View
								style={{
									width: tam * 0.62,
									height: tam * 0.62,
									borderRadius: 9,
									backgroundColor: color,
								}}
							/>
						)}
					</Animated.View>
				);
			})}
		</View>
	);
}
