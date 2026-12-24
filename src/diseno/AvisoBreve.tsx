import { useContext, useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConAnimaciones } from './animacion';
import { ESPACIO_MENU } from './Menu';
import { enModos, useEstilos } from './tema';
import { T } from './Texto';

const DURA = 4200;
/** Con un botón hay que darle tiempo a leer y tocar. */
const DURA_CON_BOTON = 6500;
type Accion = { texto: string; onPress: () => void };
type Breve = { texto: string; accion?: Accion };
let mostrar: (aviso: Breve) => void = () => {};

/** Un aviso pequeño abajo que se va solo. Para lo que no hace falta responder; si hay que elegir, `avisar`. */
export const decir = (texto: string, accion?: Accion) => mostrar({ texto, accion });

/** Va una sola vez, en `Aplicacion.tsx`. */
export function AvisoBreve() {
	const { s } = useEstilos(estilos);
	const { bottom } = useSafeAreaInsets();
	const anima = useContext(ConAnimaciones);
	/** Un objeto nuevo cada vez: el mismo texto dos veces vuelve a contar desde cero. */
	const [aviso, setAviso] = useState<Breve | null>(null);
	const [ve] = useState(() => new Animated.Value(0));
	useEffect(() => {
		mostrar = setAviso;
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
			aviso.accion ? DURA_CON_BOTON : DURA
		);
		return () => clearTimeout(reloj);
	}, [aviso, anima, ve]);
	if (!aviso) return null;
	return (
		<Animated.View
			style={[
				s.aviso,
				aviso.accion && s.conBoton,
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
			{aviso.accion && (
				<Pressable
					onPress={() => {
						aviso.accion?.onPress();
						setAviso(null);
					}}
					hitSlop={16}
					accessibilityRole="button"
				>
					<T l="detalleFuerte" c="sobreDestacado" style={s.boton}>
						{aviso.accion.texto}
					</T>
				</Pressable>
			)}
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
		conBoton: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 22,
			pointerEvents: 'box-none',
		},
		texto: { textAlign: 'center' },
		boton: { textDecorationLine: 'underline' },
	})
);
