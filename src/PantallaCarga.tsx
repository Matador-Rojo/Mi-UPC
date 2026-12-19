import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { enModos, F, useEstilos } from './estilo';

type Props = {
	/** Indica si las fuentes y el arranque mínimo ya están listos para disolver la intro. */
	listo: boolean;
	/** Se llama cuando termina la animación de salida para desmontar la pantalla. */
	onTerminar: () => void;
};

/**
 * Pantalla de entrada animada tipo intro cinematográfica (60 fps con native driver).
 * Cubre el arranque sin parpadeos y hace zoom-in + disolución suave al entrar a la app.
 */
export function PantallaCarga({ listo, onTerminar }: Props) {
	const { modo, C, s } = useEstilos(estilos);

	const [anim] = useState(() => ({
		opacidadFondo: new Animated.Value(1),
		escalaLogo: new Animated.Value(0.68),
		opacidadLogo: new Animated.Value(0),
		escalaHalo: new Animated.Value(0.45),
		opacidadHalo: new Animated.Value(0),
		opacidadTexto: new Animated.Value(0),
		despTexto: new Animated.Value(16),
		escalaLinea: new Animated.Value(0),
	}));

	const introLista = useRef(false);
	const salidaIniciada = useRef(false);
	const reducidoRef = useRef(false);
	const listoRef = useRef(listo);
	const onTerminarRef = useRef(onTerminar);

	useEffect(() => {
		listoRef.current = listo;
		onTerminarRef.current = onTerminar;
	});

	useEffect(() => {
		let vivo = true;

		const lanzarSalida = (reducido: boolean) => {
			if (salidaIniciada.current || !introLista.current || !listoRef.current) return;
			salidaIniciada.current = true;
			if (reducido) {
				Animated.timing(anim.opacidadFondo, {
					toValue: 0,
					duration: 240,
					easing: Easing.out(Easing.quad),
					useNativeDriver: true,
				}).start(() => onTerminarRef.current());
				return;
			}
			// Transición tipo Netflix: el emblema avanza suavemente hacia la cámara mientras la capa se disuelve.
			Animated.parallel([
				Animated.timing(anim.escalaLogo, {
					toValue: 1.26,
					duration: 360,
					easing: Easing.in(Easing.cubic),
					useNativeDriver: true,
				}),
				Animated.timing(anim.opacidadTexto, {
					toValue: 0,
					duration: 200,
					easing: Easing.out(Easing.quad),
					useNativeDriver: true,
				}),
				Animated.timing(anim.opacidadFondo, {
					toValue: 0,
					duration: 360,
					easing: Easing.inOut(Easing.cubic),
					useNativeDriver: true,
				}),
			]).start(() => onTerminarRef.current());
		};

		void AccessibilityInfo.isReduceMotionEnabled()
			.catch(() => false)
			.then((reducido) => {
				if (!vivo) return;
				reducidoRef.current = reducido;
				if (reducido) {
					anim.escalaLogo.setValue(1);
					anim.opacidadLogo.setValue(1);
					anim.opacidadTexto.setValue(1);
					anim.despTexto.setValue(0);
					anim.escalaLinea.setValue(1);
					introLista.current = true;
					lanzarSalida(true);
					return;
				}

				Animated.sequence([
					// Fase 1: aparece la flama limpia con su halo atmosférico.
					Animated.parallel([
						Animated.spring(anim.escalaLogo, {
							toValue: 1,
							tension: 58,
							friction: 9,
							useNativeDriver: true,
						}),
						Animated.timing(anim.opacidadLogo, {
							toValue: 1,
							duration: 340,
							easing: Easing.out(Easing.cubic),
							useNativeDriver: true,
						}),
						Animated.timing(anim.escalaHalo, {
							toValue: 1.12,
							duration: 520,
							easing: Easing.out(Easing.cubic),
							useNativeDriver: true,
						}),
						Animated.timing(anim.opacidadHalo, {
							toValue: 1,
							duration: 420,
							easing: Easing.out(Easing.quad),
							useNativeDriver: true,
						}),
					]),
					// Fase 2: firma "Mi UPC" y trazo rojo central.
					Animated.parallel([
						Animated.timing(anim.opacidadTexto, {
							toValue: 1,
							duration: 300,
							easing: Easing.out(Easing.cubic),
							useNativeDriver: true,
						}),
						Animated.timing(anim.despTexto, {
							toValue: 0,
							duration: 320,
							easing: Easing.out(Easing.cubic),
							useNativeDriver: true,
						}),
						Animated.timing(anim.escalaLinea, {
							toValue: 1,
							duration: 340,
							easing: Easing.out(Easing.cubic),
							useNativeDriver: true,
						}),
					]),
					// Pausa breve para que la marca respire antes de entrar.
					Animated.delay(240),
				]).start(({ finished }) => {
					if (!vivo || !finished) return;
					introLista.current = true;
					lanzarSalida(false);
				});
			});

		return () => {
			vivo = false;
		};
	}, [anim]);

	useEffect(() => {
		if (!listo || !introLista.current || salidaIniciada.current) return;
		salidaIniciada.current = true;
		if (reducidoRef.current) {
			Animated.timing(anim.opacidadFondo, {
				toValue: 0,
				duration: 240,
				easing: Easing.out(Easing.quad),
				useNativeDriver: true,
			}).start(() => onTerminarRef.current());
			return;
		}
		Animated.parallel([
			Animated.timing(anim.escalaLogo, {
				toValue: 1.26,
				duration: 360,
				easing: Easing.in(Easing.cubic),
				useNativeDriver: true,
			}),
			Animated.timing(anim.opacidadTexto, {
				toValue: 0,
				duration: 200,
				easing: Easing.out(Easing.quad),
				useNativeDriver: true,
			}),
			Animated.timing(anim.opacidadFondo, {
				toValue: 0,
				duration: 360,
				easing: Easing.inOut(Easing.cubic),
				useNativeDriver: true,
			}),
		]).start(() => onTerminarRef.current());
	}, [anim, listo]);

	return (
		<Animated.View
			style={[s.capa, { opacity: anim.opacidadFondo }]}
			pointerEvents="auto"
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
		>
			<LinearGradient
				colors={C.atmDegradado}
				locations={[0, 0.48, 1]}
				start={{ x: 0.1, y: 0 }}
				end={{ x: 0.9, y: 1 }}
				style={StyleSheet.absoluteFill}
			/>
			<View style={s.centro}>
				<Animated.View
					style={[
						s.halo,
						{
							opacity: anim.opacidadHalo,
							transform: [{ scale: anim.escalaHalo }],
						},
					]}
				/>
				<Animated.View
					style={{
						opacity: anim.opacidadLogo,
						transform: [{ scale: anim.escalaLogo }],
					}}
				>
					<Image
						source={require('../assets/logo-upc.png')}
						style={[s.logo, { tintColor: modo === 'claro' ? C.rojo : '#FFFFFF' }]}
					/>
				</Animated.View>
				<Animated.View
					style={[
						s.firma,
						{
							opacity: anim.opacidadTexto,
							transform: [{ translateY: anim.despTexto }],
						},
					]}
				>
					<Text style={s.titulo}>Mi UPC</Text>
					<Animated.View
						style={[s.linea, { transform: [{ scaleX: anim.escalaLinea }] }]}
					/>
				</Animated.View>
			</View>
		</Animated.View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		capa: {
			position: 'absolute',
			left: 0,
			right: 0,
			top: 0,
			bottom: 0,
			zIndex: 999,
			alignItems: 'center',
			justifyContent: 'center',
		},
		centro: {
			alignItems: 'center',
			justifyContent: 'center',
		},
		halo: {
			position: 'absolute',
			width: 220,
			height: 220,
			borderRadius: 110,
			backgroundColor: C.atmMarcaAgua,
		},
		logo: {
			width: 96,
			height: 96,
			resizeMode: 'contain',
		},
		firma: {
			alignItems: 'center',
			marginTop: 22,
		},
		titulo: {
			fontFamily: F.editorial,
			fontSize: 24,
			fontWeight: '700',
			letterSpacing: 1.2,
			color: C.texto,
		},
		linea: {
			marginTop: 10,
			width: 36,
			height: 3,
			borderRadius: 2,
			backgroundColor: C.rojo,
		},
	})
);
