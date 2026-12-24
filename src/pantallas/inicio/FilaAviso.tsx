import { useContext, useEffect, useState, type ComponentProps } from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';
import { ConAnimaciones, frena, rebote } from '../../diseno/animacion';
import { Aro } from '../../diseno/Aro';
import { type NombreIcono } from '../../diseno/Icono';
import { CuadroIcono, Fila } from '../../diseno/piezas';
import { useTonos, type NombreTono, type Tono } from '../../diseno/tonos';
import { Cubo, useParte } from './Cubo';

/** Cuánto hay que jalar para que se borre al soltar. */
const TOPE = 110;
const ICONO = 46;
const ARO = 60;

/** Un aviso que se borra jalándolo a cualquier lado: el ícono se vuelve basurero, el aro se llena y el título se tacha. */
export function FilaAviso({
	icono,
	tono,
	seVa,
	onBorrar,
	...fila
}: Pick<ComponentProps<typeof Fila>, 'titulo' | 'sub' | 'derecha' | 'leida' | 'onPress'> & {
	icono: NombreIcono;
	tono: NombreTono | Tono;
	/** Con «Borrar todo»: cuántos milisegundos espera su turno para irse sola. */
	seVa?: number;
	onBorrar: () => void;
}) {
	const anima = useContext(ConAnimaciones);
	const [x] = useState(() => new Animated.Value(0));
	/** Al soltar: de 0 a 1 se va el aviso; de 1 a 2 se cierra su hueco. */
	const [fin] = useState(() => new Animated.Value(0));
	const [alto, setAlto] = useState(0);
	const [yendose, setYendose] = useState(false);
	const jalado = x.interpolate({
		inputRange: [-TOPE, 0, TOPE],
		outputRange: [1, 0, 1],
		extrapolate: 'clamp',
	});

	// Mueve la altura: el motor nativo no puede. Son pocas piezas y medio segundo.
	const ir = (valor: Animated.Value, toValue: number, duration: number) =>
		Animated.timing(valor, { toValue, duration, easing: frena, useNativeDriver: false });
	const soltar = (dx: number) => {
		if (Math.abs(dx) < TOPE) return ir(x, 0, anima ? 320 : 0).start();
		if (!anima) return onBorrar();
		setYendose(true);
		Animated.sequence([ir(fin, 1, 300), ir(fin, 2, 220)]).start(onBorrar);
	};
	useEffect(() => {
		if (seVa === undefined) return;
		const irse = Animated.sequence([
			Animated.delay(seVa),
			Animated.timing(x, {
				toValue: TOPE,
				duration: 260,
				easing: frena,
				useNativeDriver: false,
			}),
			Animated.timing(fin, {
				toValue: 1,
				duration: 260,
				easing: frena,
				useNativeDriver: false,
			}),
		]);
		irse.start();
		return () => irse.stop();
	}, [seVa, x, fin]);
	const { panHandlers } = PanResponder.create({
		// Un toque abre el aviso y hacia arriba o abajo se desliza la lista: solo jala si va de costado.
		onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
			!yendose &&
			seVa === undefined &&
			Math.abs(dx) > 10 &&
			Math.abs(dx) > 1.5 * Math.abs(dy),
		onPanResponderMove: (_, { dx }) => x.setValue(dx),
		onPanResponderRelease: (_, { dx }) => soltar(dx),
		onPanResponderTerminationRequest: () => false,
		onPanResponderTerminate: () => soltar(0),
	});

	return (
		<Animated.View
			{...panHandlers}
			onLayout={(e) => !yendose && setAlto(e.nativeEvent.layout.height)}
			style={
				yendose && {
					overflow: 'hidden',
					pointerEvents: 'none',
					height: fin.interpolate({
						inputRange: [1, 2],
						outputRange: [alto, 0],
						extrapolate: 'clamp',
					}),
				}
			}
		>
			<Animated.View
				style={{
					transform: [
						{
							translateX: x.interpolate({
								inputRange: [-TOPE, TOPE],
								outputRange: [-10, 14],
								extrapolate: 'clamp',
							}),
						},
					],
				}}
			>
				<Animated.View
					style={{
						opacity: Animated.multiply(
							jalado.interpolate({ inputRange: [0, 1], outputRange: [1, 0.5] }),
							fin.interpolate({
								inputRange: [0, 0.6],
								outputRange: [1, 0],
								extrapolate: 'clamp',
							})
						),
					}}
				>
					<Fila
						{...fila}
						izquierda={
							<Animated.View
								style={{
									opacity: jalado.interpolate({
										inputRange: [0, 0.45],
										outputRange: [1, 0],
										extrapolate: 'clamp',
									}),
								}}
							>
								<CuadroIcono icono={icono} tono={fila.leida ? 'leido' : tono} />
							</Animated.View>
						}
						borrable={{ tachado: jalado, onBorrar }}
					/>
				</Animated.View>
				<Basurero x={x} jalado={jalado} fin={fin} />
			</Animated.View>
		</Animated.View>
	);
}

/** Lo que reemplaza al ícono. Escucha el dedo aparte, para que al jalar solo se dibuje esto. */
function Basurero({
	x,
	jalado,
	fin,
}: {
	x: Animated.Value;
	jalado: Animated.AnimatedInterpolation<number>;
	fin: Animated.Value;
}) {
	const { cuadro, icono } = useTonos()('alerta');
	const parte = useParte(x, TOPE);
	const [tapa] = useState(() => new Animated.Value(0));
	const listo = parte === 1;
	useEffect(() => {
		const abre = Animated.timing(tapa, {
			toValue: listo ? 1 : 0,
			duration: listo ? 420 : 160,
			easing: listo ? rebote : frena,
			useNativeDriver: false,
		});
		abre.start();
		return () => abre.stop();
	}, [listo, tapa]);
	// Siempre puesto, aunque no se vea: si se creara al jalar, el dibujo llegaría tarde.
	return (
		<View style={s.lugar}>
			<Animated.View
				style={{
					transform: [
						{
							scale: Animated.multiply(
								tapa.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }),
								fin.interpolate({
									inputRange: [0, 0.35, 1],
									outputRange: [1, 1.08, 0],
									extrapolate: 'clamp',
								})
							),
						},
					],
				}}
			>
				<Animated.View
					style={[
						s.circulo,
						{
							backgroundColor: cuadro,
							opacity: jalado.interpolate({
								inputRange: [0.25, 0.5],
								outputRange: [0, 1],
								extrapolate: 'clamp',
							}),
						},
					]}
				>
					<Cubo
						tapa={tapa.interpolate({ inputRange: [0, 1], outputRange: [0, 1] })}
						color={icono}
					/>
				</Animated.View>
				{!listo && (
					<View style={s.aro}>
						<Aro
							tam={ARO}
							grosor={3.5}
							parte={parte}
							color={cuadro}
							via="transparent"
						/>
					</View>
				)}
			</Animated.View>
		</View>
	);
}

const s = StyleSheet.create({
	lugar: {
		position: 'absolute',
		left: 0,
		top: 0,
		bottom: 0,
		justifyContent: 'center',
		pointerEvents: 'none',
	},
	circulo: {
		width: ICONO,
		height: ICONO,
		borderRadius: ICONO / 2,
		alignItems: 'center',
		justifyContent: 'center',
	},
	aro: { position: 'absolute', left: (ICONO - ARO) / 2, top: (ICONO - ARO) / 2 },
});
