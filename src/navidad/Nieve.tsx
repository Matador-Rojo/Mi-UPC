import { useContext, useEffect, useState } from 'react';
import { Animated, AppState, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ConAnimaciones } from '../diseno/animacion';
import { Dibujo } from '../diseno/Dibujo';
import { useColores } from '../diseno/tema';

const COPOS = 26;
/** Lo que tarda en repetirse; cada copo cae un número entero de veces para que no salte. */
const CICLO = 60_000;
/** Tiempo que la app pasó fuera de la pantalla: ahí la nieve se congela. */
let fuera = 0;
/** Por dónde va la nevada, de 0 a 1. Sale de la hora, así que al volver del TIU sigue donde iba. */
const avance = () => ((Date.now() - fuera) % CICLO) / CICLO;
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
	const [reloj] = useState(() => new Animated.Value(avance()));
	useEffect(() => {
		if (!anima) return;
		let caida: Animated.CompositeAnimation;
		const caer = () => {
			const desde = avance();
			reloj.setValue(desde);
			// Cada repetición va de `desde` a `desde + 1`, que se ven igual: no hay corte.
			caida = Animated.loop(
				Animated.timing(reloj, {
					toValue: desde + 1,
					duration: CICLO,
					easing: Easing.linear,
					useNativeDriver: true,
				})
			);
			caida.start();
		};
		caer();
		// Si siguiera corriendo con la pantalla apagada, al volver saltaría a otro sitio.
		let salio = 0;
		const estado = AppState.addEventListener('change', (e) => {
			if (e !== 'active' && !salio) {
				salio = Date.now();
				caida.stop();
			} else if (e === 'active' && salio) {
				fuera += Date.now() - salio;
				salio = 0;
				caer();
			}
		});
		return () => {
			estado.remove();
			caida.stop();
		};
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
				// El reloj llega casi a 2, por eso son dos ciclos. Cada vuelta termina abajo y sigue arriba: dos puntos juntos hacen el salto, fuera de la pantalla.
				const tiempos: number[] = [0],
					alturas: number[] = [inicio * recorrido - 40];
				for (let v = 0; v < 2 * vueltas; v++) {
					const corte = (v + 1 - inicio) / vueltas;
					tiempos.push(corte, corte + 1e-5);
					alturas.push(recorrido - 40, -40);
				}
				tiempos.push(2 + 2e-5);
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
