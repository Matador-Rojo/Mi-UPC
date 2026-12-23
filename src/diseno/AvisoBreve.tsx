import { useContext, useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConAnimaciones } from './animacion';
import { ESPACIO_MENU } from './Menu';
import { enModos, useEstilos } from './tema';
import { T } from './Texto';

const DURA = 4200;
let mostrar: (texto: string) => void = () => {};

/** Un aviso pequeño abajo que se va solo. Para lo que no hace falta responder; si hay que elegir, `avisar`. */
export const decir = (texto: string) => mostrar(texto);

/** Va una sola vez, en `Aplicacion.tsx`. */
export function AvisoBreve() {
	const { s } = useEstilos(estilos);
	const { bottom } = useSafeAreaInsets();
	const anima = useContext(ConAnimaciones);
	/** Un objeto nuevo cada vez: el mismo texto dos veces vuelve a contar desde cero. */
	const [aviso, setAviso] = useState<{ texto: string } | null>(null);
	const [ve] = useState(() => new Animated.Value(0));
	useEffect(() => {
		mostrar = (texto) => setAviso({ texto });
		return () => {
			mostrar = () => {};
		};
	}, []);
	useEffect(() => {
		if (!aviso) return;
		const ir = (toValue: number) =>
			Animated.timing(ve, { toValue, duration: anima ? 220 : 0, useNativeDriver: true });
		ir(1).start();
		const reloj = setTimeout(
			() => ir(0).start(({ finished }) => finished && setAviso(null)),
			DURA
		);
		return () => clearTimeout(reloj);
	}, [aviso, anima, ve]);
	if (!aviso) return null;
	return (
		<Animated.View
			style={[
				s.aviso,
				{
					bottom: Math.max(bottom + 6, 14) + ESPACIO_MENU - 4,
					opacity: ve,
					transform: [
						{
							translateY: ve.interpolate({
								inputRange: [0, 1],
								outputRange: [16, 0],
							}),
						},
					],
				},
			]}
			accessibilityLiveRegion="polite"
		>
			<T l="detalleFuerte" c="sobreDestacado" style={s.texto}>
				{aviso.texto}
			</T>
		</Animated.View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		aviso: {
			position: 'absolute',
			alignSelf: 'center',
			marginHorizontal: 24,
			paddingVertical: 14,
			paddingHorizontal: 22,
			borderRadius: 25,
			...C.destacado,
			boxShadow: C.menu.sombra,
			pointerEvents: 'none',
		},
		texto: { textAlign: 'center' },
	})
);
