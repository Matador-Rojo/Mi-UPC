import LottieView from 'lottie-react-native';
import { useContext, useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { ConAnimaciones, suave as arranca } from '../../diseno/animacion';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { dibujoQuieto, figura, grupo, linea as pincel, relleno } from '../../diseno/vector';

const ALTO = 158;
const BASE = 121;
/** Con menos de punto y medio de diferencia no se estira más: exageraría el cambio entre ciclos. */
const RANGO_MINIMO = 1.5;

type Punto = { x: number; y: number };
/** La línea y su relleno como dibujo de Lottie, que ya viene en la app: sale lisa, sin uniones entre trozos. */
function dibujar(
	puntos: Punto[],
	ancho: number,
	linea: string,
	[bajo, fuerza]: readonly [string, number]
) {
	const ultimo = puntos[puntos.length - 1];
	// Sale de un borde de la tarjeta y termina en el otro.
	const camino = [{ x: -8, y: puntos[0].y }, ...puntos, { x: ancho + 8, y: ultimo.y }];
	const esquinas = [
		{ x: ancho + 8, y: ALTO },
		{ x: -8, y: ALTO },
	];
	const trazo = (cierra: boolean) => {
		const todos = cierra ? [...camino, ...esquinas] : camino;
		/** Cuánto tira cada punto hacia su vecino: la mitad del camino, siempre horizontal. */
		const tira = (de: number, a: number) =>
			de >= camino.length || !camino[a] ? [0, 0] : [(camino[a].x - camino[de].x) / 2, 0];
		return figura({
			c: cierra,
			v: todos.map((p) => [p.x, p.y]),
			i: todos.map((_, n) => tira(n, n - 1)),
			o: todos.map((_, n) => tira(n, n + 1)),
		});
	};
	return dibujoQuieto(ancho, ALTO, [
		grupo(trazo(false), pincel(linea, 5)),
		grupo(trazo(true), relleno(bajo, fuerza)),
	]);
}

/** Los promedios unidos por una línea de borde a borde. */
export function Curva({ puntos }: { puntos: { nombre: string; valor: number }[] }) {
	const { C, s } = useEstilos(estilos);
	const [ancho, setAncho] = useState(0);
	const anima = useContext(ConAnimaciones);
	const [dibujo] = useState(() => new Animated.Value(anima ? 0 : 1));
	useEffect(() => {
		const trazo = Animated.timing(dibujo, {
			toValue: 1,
			delay: 260,
			duration: anima ? 900 : 0,
			easing: arranca,
			useNativeDriver: true,
		});
		trazo.start();
		return () => trazo.stop();
	}, [anima, dibujo]);
	const valores = puntos.map((p) => p.valor);
	const minimo = Math.min(...valores),
		rango = Math.max(RANGO_MINIMO, Math.max(...valores) - minimo);
	const margen = 46;
	const x = (i: number) =>
		puntos.length === 1 ? ancho / 2 : margen + (i * (ancho - 2 * margen)) / (puntos.length - 1);
	const y = (v: number) => 84 - ((v - minimo) / rango) * 44;
	return (
		<View
			style={{ height: ALTO }}
			onLayout={(e) => setAncho(e.nativeEvent.layout.width)}
			accessible
			accessibilityLabel={puntos.map((p) => `${p.nombre}: ${p.valor.toFixed(2)}`).join(', ')}
		>
			{ancho > 0 && (
				<>
					{/* Una ventana que avanza sobre la línea quieta: así se dibuja sola. */}
					<Animated.View
						style={[
							s.ventana,
							{
								transform: [
									{
										translateX: dibujo.interpolate({
											inputRange: [0, 1],
											outputRange: [-ancho, 0],
										}),
									},
								],
							},
						]}
					>
						<Animated.View
							style={[
								s.trozo,
								{
									transform: [
										{
											translateX: dibujo.interpolate({
												inputRange: [0, 1],
												outputRange: [ancho, 0],
											}),
										},
									],
								},
							]}
						>
							<LottieView
								source={dibujar(
									puntos.map((p, i) => ({ x: x(i), y: y(p.valor) })),
									ancho,
									C.curva,
									C.bajoCurva
								)}
								style={{ width: ancho, height: ALTO }}
							/>
						</Animated.View>
					</Animated.View>
					{puntos.map((p, i) => {
						const llega = Math.min(0.86, x(i) / ancho);
						return (
							<Animated.View
								key={p.nombre}
								style={[
									s.trozo,
									{
										opacity: dibujo.interpolate({
											inputRange: [llega, llega + 0.14],
											outputRange: [0, 1],
											extrapolate: 'clamp',
										}),
									},
								]}
							>
								{i === puntos.length - 1 && (
									<View
										style={[
											s.ultimo,
											{ left: x(i) - 11, top: y(p.valor) - 11 },
										]}
									/>
								)}
								<T
									l="detalleFuerte"
									style={[s.rotulo, { left: x(i) - 40, top: y(p.valor) - 34 }]}
									maxFontSizeMultiplier={1.15}
								>
									{p.valor.toFixed(2)}
								</T>
								<T
									l="chico"
									style={[s.rotulo, { left: x(i) - 40, top: BASE }]}
									maxFontSizeMultiplier={1.15}
								>
									{p.nombre}
								</T>
							</Animated.View>
						);
					})}
				</>
			)}
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		ventana: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
		trozo: { ...StyleSheet.absoluteFill },
		ultimo: {
			position: 'absolute',
			width: 22,
			height: 22,
			borderRadius: 11,
			backgroundColor: C.rojo,
			borderWidth: 4,
			borderColor: '#FFFFFF',
		},
		rotulo: { position: 'absolute', width: 80, textAlign: 'center' },
	})
);
