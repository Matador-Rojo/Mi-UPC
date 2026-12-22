import { useContext, useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { ConAnimaciones, suave as arranca } from '../../diseno/animacion';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';

const ALTO = 150;
const BASE = 118;
/** Trozos por tramo: tan cortos que se ven como una sola línea. */
const TROZOS = 24;
/** Con menos de punto y medio de diferencia no se estira más: exageraría el cambio entre ciclos. */
const RANGO_MINIMO = 1.5;
const suave = (u: number) => u * u * (3 - 2 * u);

/** Línea que une los promedios. Va con piezas de React Native: no hace falta una librería de gráficos. */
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
	const y = (v: number) => 94 - ((v - minimo) / rango) * 60;
	const camino = puntos.slice(1).flatMap((p, i) =>
		Array.from({ length: TROZOS }, (_, k) => {
			const en = (u: number) => ({
				x: x(i) + (x(i + 1) - x(i)) * u,
				y: y(valores[i]) + (y(p.valor) - y(valores[i])) * suave(u),
			});
			return { de: en(k / TROZOS), a: en((k + 1) / TROZOS) };
		})
	);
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
							{camino.map(({ de, a }, i) => {
								const medio = (de.y + a.y) / 2,
									largo = Math.hypot(a.x - de.x, a.y - de.y) + 1.5;
								return (
									<View key={i} style={s.trozo}>
										<View
											style={[
												s.area,
												{
													left: de.x,
													width: a.x - de.x + 0.3,
													top: medio,
													height: BASE - medio,
												},
											]}
										/>
										<View
											style={[
												s.linea,
												{
													left: (de.x + a.x) / 2 - largo / 2,
													top: medio - 2,
													width: largo,
													transform: [
														{
															rotate: `${Math.atan2(a.y - de.y, a.x - de.x)}rad`,
														},
													],
												},
											]}
										/>
									</View>
								);
							})}
						</Animated.View>
					</Animated.View>
					{puntos.map((p, i) => {
						const ultimo = i === puntos.length - 1,
							radio = ultimo ? 11 : 6,
							llega = Math.min(0.86, x(i) / ancho);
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
								<View
									style={[
										s.punto,
										{
											left: x(i) - radio,
											top: y(p.valor) - radio,
											width: 2 * radio,
											height: 2 * radio,
											borderRadius: radio,
										},
										ultimo && s.ultimo,
									]}
								/>
								<T
									l="detalleFuerte"
									c="sobreDestacado"
									style={[
										s.rotulo,
										{ left: x(i) - 40, top: y(p.valor) - radio - 23 },
									]}
									maxFontSizeMultiplier={1.15}
								>
									{p.valor.toFixed(2)}
								</T>
								<T
									l="chico"
									color={C.destacadoSuave}
									style={[s.rotulo, { left: x(i) - 40, top: BASE + 10 }]}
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

const estilos = enModos((C, modo) =>
	StyleSheet.create({
		ventana: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
		trozo: { ...StyleSheet.absoluteFill },
		area: {
			position: 'absolute',
			backgroundColor: modo === 'rojo' ? C.rojo : C.sobreDestacado,
			opacity: 0.1,
		},
		linea: {
			position: 'absolute',
			height: 4,
			borderRadius: 2,
			backgroundColor: modo === 'rojo' ? C.rojo : C.sobreDestacado,
		},
		punto: {
			position: 'absolute',
			backgroundColor: modo === 'rojo' ? C.rojo : C.sobreDestacado,
		},
		ultimo: { backgroundColor: C.rojo, borderWidth: 4, borderColor: '#FFFFFF' },
		rotulo: { position: 'absolute', width: 80, textAlign: 'center' },
	})
);
