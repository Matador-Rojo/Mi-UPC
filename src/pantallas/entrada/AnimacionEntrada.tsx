import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import { suave, tramo } from '../../diseno/animacion';
import { Dibujo } from '../../diseno/Dibujo';
import { useColores } from '../../diseno/tema';
import { LogoEsquina } from './LogoEsquina';
import { colorLogo, useMedidas } from './medidas';

/** Antes de cero no se mueve nada: si el teléfono se traba al arrancar, lo que se pierde es esto. */
export const INICIO_ENTRADA = -180;
const FIN_ENTRADA = 1700;
/** Si la imagen del logo no avisa que cargó, se empieza igual. */
const ESPERA = 800;

/**
 * Los logos que se mueven al abrir la app. Lo demás (fondo, frase, menú) lo anima cada pieza con el mismo reloj.
 * Sin sesión, el logo se divide: uno va a la esquina y el otro crece y queda de fondo. Con sesión, crece y se desvanece.
 */
export function AnimacionEntrada({
	reloj,
	listo,
	aPortada,
	conAnimaciones,
	onTerminar,
}: {
	reloj: Animated.Value;
	/** Las letras ya cargaron y la pantalla que se abre ya está detrás. */
	listo: boolean;
	aPortada: boolean;
	conAnimaciones: boolean;
	onTerminar: () => void;
}) {
	const { modo, C } = useColores();
	const { centro, esquina, grande } = useMedidas();
	const [logoListo, setLogoListo] = useState(false);
	/** `null` mientras no se sabe si el teléfono tiene las animaciones apagadas. */
	const [quieta, setQuieta] = useState<boolean | null>(conAnimaciones ? null : true);
	useEffect(() => {
		let vivo = true;
		void AccessibilityInfo.isReduceMotionEnabled()
			.catch(() => false)
			.then((reducido) => vivo && setQuieta((q) => q ?? reducido));
		const espera = setTimeout(() => setLogoListo(true), ESPERA);
		return () => {
			vivo = false;
			clearTimeout(espera);
		};
	}, []);

	const empieza = listo && logoListo && quieta !== null;
	useEffect(() => {
		if (!empieza) return;
		if (quieta) {
			reloj.setValue(FIN_ENTRADA);
			const corte = setTimeout(onTerminar, 250);
			return () => clearTimeout(corte);
		}
		const animacion = Animated.timing(reloj, {
			toValue: FIN_ENTRADA,
			duration: FIN_ENTRADA - INICIO_ENTRADA,
			easing: Easing.linear,
			useNativeDriver: true,
		});
		// Dos cuadros después: para entonces la pantalla de detrás ya está dibujada.
		let cuadro = requestAnimationFrame(() => {
			cuadro = requestAnimationFrame(() =>
				animacion.start(({ finished }) => finished && onTerminar())
			);
		});
		return () => {
			cancelAnimationFrame(cuadro);
			animacion.stop();
		};
		// Si cambiara `onTerminar`, la entrada no debe empezar de nuevo.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [empieza, quieta, reloj]);

	const color = colorLogo(C, modo);
	const lado = grande.lado;
	/** De estar en el centro a su sitio: `x` e `y` son el centro de llegada. */
	const viaje = (
		tam: number,
		x: number,
		y: number,
		final: number,
		desde: number,
		dura: number
	) => ({
		position: 'absolute' as const,
		left: centro.x - tam / 2,
		top: centro.y - tam / 2,
		width: tam,
		height: tam,
		transform: [
			{ translateX: tramo(reloj, desde, dura, [0, x - centro.x], suave) },
			{ translateY: tramo(reloj, desde, dura, [0, y - centro.y], suave) },
			{ scale: tramo(reloj, desde, dura, [centro.lado / tam, final / tam], suave) },
		],
	});
	const cargo = () => setLogoListo(true);
	return (
		<View
			style={[StyleSheet.absoluteFill, { overflow: 'hidden', pointerEvents: 'none' }]}
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
		>
			<Animated.View
				style={[
					aPortada
						? viaje(
								lado,
								grande.izquierda + lado / 2,
								grande.arriba + lado / 2,
								lado,
								260,
								820
							)
						: viaje(lado, centro.x, centro.y, 900, 260, 620),
					{
						opacity: aPortada
							? tramo(reloj, 270, 300, [1, 0])
							: tramo(reloj, 430, 300, [1, 0], (u) => u),
					},
				]}
			>
				<Dibujo n="logo" tam={lado} color={color} onListo={cargo} />
			</Animated.View>
			{aPortada && (
				<Animated.View
					style={viaje(
						esquina.lado * 3,
						esquina.izquierda + esquina.lado / 2,
						esquina.arriba + esquina.lado / 2,
						esquina.lado,
						260,
						700
					)}
				>
					<LogoEsquina tam={esquina.lado * 3} />
				</Animated.View>
			)}
		</View>
	);
}
