import { useContext, useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type ImageStyle } from 'react-native';
import { ConAnimaciones } from '../diseno/animacion';
import { useColores } from '../diseno/tema';

const CORDON = {
	claro: require('../../assets/navidad/luces.png'),
	oscuro: require('../../assets/navidad/luces-oscuro.png'),
};
const BRILLOS = [
	require('../../assets/navidad/luces-brillo-1.png'),
	require('../../assets/navidad/luces-brillo-2.png'),
];

/** Luces sobre el borde de una tarjeta. Los focos se encienden por turnos, sin parpadeos bruscos. */
export function Luces() {
	const { modo } = useColores();
	const anima = useContext(ConAnimaciones);
	const [turno] = useState(() => new Animated.Value(0.5));
	useEffect(() => {
		if (!anima) {
			turno.setValue(0.5);
			return;
		}
		const paso = (toValue: number) =>
			Animated.timing(turno, {
				toValue,
				duration: 1200,
				easing: Easing.inOut(Easing.quad),
				useNativeDriver: true,
			});
		const ronda = Animated.loop(Animated.sequence([paso(1), paso(0)]));
		ronda.start();
		return () => ronda.stop();
	}, [anima, turno]);
	return (
		<View style={s.luces}>
			<Animated.Image
				source={CORDON[modo === 'oscuro' ? 'oscuro' : 'claro']}
				style={s.capa}
			/>
			<Animated.Image source={BRILLOS[0]} style={[s.capa, { opacity: turno }]} />
			<Animated.Image
				source={BRILLOS[1]}
				style={[
					s.capa,
					{ opacity: turno.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) },
				]}
			/>
		</View>
	);
}

const capa: ImageStyle = {
	position: 'absolute',
	left: 0,
	top: 0,
	width: '100%',
	height: '100%',
	resizeMode: 'stretch',
};
const s = StyleSheet.create({
	luces: { position: 'absolute', left: 0, right: 0, top: -7, height: 44, pointerEvents: 'none' },
	capa,
});
