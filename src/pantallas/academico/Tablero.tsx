import { useContext, useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ConAnimaciones, suave } from '../../diseno/animacion';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonos } from '../../diseno/tonos';

export type NivelDeMalla = { nivel: string; estado: string; aprobados: number; cursos: number };

const COLUMNAS = 4;
const AIRE = 10;
const ALTO = 88;
/** Lo que deja a los lados toda pantalla. */
const MARGENES = 40;

/** Todos los niveles de la carrera a la vista. Cada cuadro se llena con lo que llevas aprobado. */
export function Tablero({
	niveles,
	elegido,
	onElegir,
}: {
	niveles: NivelDeMalla[];
	elegido: string;
	onElegir: (nivel: string) => void;
}) {
	const { s } = useEstilos(estilos);
	const ancho = Math.floor(
		(useWindowDimensions().width - MARGENES - (COLUMNAS - 1) * AIRE) / COLUMNAS
	);
	const anima = useContext(ConAnimaciones);
	const [sube] = useState(() => new Animated.Value(anima ? 0 : 1));
	useEffect(() => {
		// El alto no lo mueve el motor nativo.
		const llenado = Animated.timing(sube, {
			toValue: 1,
			delay: 300,
			duration: anima ? 820 : 0,
			easing: suave,
			useNativeDriver: false,
		});
		llenado.start();
		return () => llenado.stop();
	}, [sube, anima]);
	return (
		<View style={s.tablero}>
			{niveles.map((n) => (
				<Cuadro
					key={n.nivel}
					nivel={n}
					// «Inicial» no es un número: necesita el doble de sitio.
					ancho={n.nivel === 'Inicial' ? 2 * ancho + AIRE : ancho}
					sube={sube}
					elegido={n.nivel === elegido}
					onElegir={() => onElegir(n.nivel)}
				/>
			))}
		</View>
	);
}

function Cuadro({
	nivel: n,
	ancho,
	sube,
	elegido,
	onElegir,
}: {
	nivel: NivelDeMalla;
	ancho: number;
	sube: Animated.Value;
	elegido: boolean;
	onElegir: () => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	const verde = useTonos()('verde');
	const parte = n.cursos ? n.aprobados / n.cursos : 0;
	const completo = parte >= 1;
	const letras = (color: string) => (
		<View style={s.letras}>
			<T
				l={n.nivel === 'Inicial' ? 'bloque' : 'pantalla'}
				color={color}
				maxFontSizeMultiplier={1}
			>
				{n.nivel}
			</T>
			<T l="chicoFuerte" color={color} maxFontSizeMultiplier={1.2}>
				{n.aprobados} de {n.cursos}
			</T>
		</View>
	);
	return (
		<Pressable
			onPress={onElegir}
			style={({ pressed }) => [
				s.cuadro,
				{ width: ancho },
				elegido && s.elegido,
				pressed && s.presionado,
			]}
			accessibilityRole="button"
			accessibilityState={{ selected: elegido }}
			accessibilityLabel={`Nivel ${n.nivel.toLowerCase()}, ${n.estado}: ${n.aprobados} de ${n.cursos} cursos aprobados`}
		>
			<View style={s.dentro}>
				{!completo && (
					<Animated.View
						style={[
							s.relleno,
							s.aMedias,
							{
								backgroundColor: verde.solido,
								height: sube.interpolate({
									inputRange: [0, 1],
									outputRange: [0, ALTO * parte],
								}),
							},
						]}
					/>
				)}
				{letras(C.texto)}
				{completo && (
					// Lleva sus propias letras: cambian de color justo por donde va subiendo.
					<Animated.View
						style={[
							s.relleno,
							{
								backgroundColor: verde.solido,
								height: sube.interpolate({
									inputRange: [0, 1],
									outputRange: [0, ALTO],
								}),
							},
						]}
					>
						{letras(modo === 'negro' ? verde.sobre : verde.cifra)}
					</Animated.View>
				)}
			</View>
		</Pressable>
	);
}

const estilos = enModos((C, modo) =>
	StyleSheet.create({
		tablero: { flexDirection: 'row', flexWrap: 'wrap', gap: AIRE },
		cuadro: { height: ALTO, borderRadius: 24 },
		elegido: {
			outlineColor: C.texto,
			outlineWidth: 3,
			outlineOffset: 2,
			outlineStyle: 'solid',
		},
		presionado: { opacity: 0.65 },
		dentro: {
			flex: 1,
			borderRadius: 24,
			overflow: 'hidden',
			backgroundColor: C.tarjeta,
			...(modo === 'negro' && { borderWidth: 1, borderColor: C.menu.borde }),
		},
		relleno: {
			position: 'absolute',
			left: 0,
			right: 0,
			bottom: 0,
			overflow: 'hidden',
		},
		aMedias: { opacity: { claro: 0.35, oscuro: 0.8, rojo: 0.4, negro: 0.28 }[modo] },
		letras: {
			position: 'absolute',
			left: 0,
			right: 0,
			bottom: 0,
			height: ALTO,
			alignItems: 'center',
			justifyContent: 'center',
		},
	})
);
