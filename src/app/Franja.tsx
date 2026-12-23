import { useContext, useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConAnimaciones } from '../diseno/animacion';
import { Icono } from '../diseno/Icono';
import { ESPACIO_MENU } from '../diseno/Menu';
import { enModos, useEstilos } from '../diseno/tema';
import { T } from '../diseno/Texto';

export type Mensaje = {
	texto: string;
	/** Segunda línea. */
	detalle?: string;
	/** Lo que va delante. Con él, el aviso es más alto y su acción, un botón. */
	dibujo?: ReactNode;
	acciones: { texto: string; fuerte?: boolean; onPress: () => void }[];
	/** Muestra la equis. */
	onCerrar?: () => void;
};

export const ALTO_FRANJA = 68;
export const LADO_FRANJA = 14;
export const useAbajoFranja = () => Math.max(useSafeAreaInsets().bottom + 6, 14) + ESPACIO_MENU - 4;

/** Un mensaje a la vez, encima del menú. */
export function Franja({ texto, detalle, dibujo, acciones, onCerrar }: Mensaje) {
	const { C, s } = useEstilos(estilos);
	const bottom = useAbajoFranja();
	const llega = useLlega();
	return (
		<Animated.View
			style={[s.franja, !!dibujo && s.alta, { bottom }, llega]}
			accessibilityLiveRegion="polite"
		>
			{dibujo}
			<View style={s.todo}>
				<T
					l={detalle ? 'cuerpoFuerte' : 'detalle'}
					c="sobreDestacado"
					numberOfLines={detalle ? 1 : undefined}
					maxFontSizeMultiplier={1.2}
				>
					{texto}
				</T>
				{!!detalle && (
					<T
						l="chico"
						c="sobreDestacado"
						numberOfLines={1}
						maxFontSizeMultiplier={1.2}
						style={s.detalle}
					>
						{detalle}
					</T>
				)}
			</View>
			{acciones.map((a) => (
				<Pressable
					key={a.texto}
					onPress={a.onPress}
					hitSlop={{ top: 6, bottom: 6 }}
					style={({ pressed }) => [
						s.accion,
						!!dibujo && s.boton,
						a.fuerte && s.fuerte,
						pressed && s.presionado,
					]}
					accessibilityRole="button"
				>
					<T
						l="detalleFuerte"
						color={a.fuerte ? '#FFFFFF' : dibujo ? C.destacado : C.sobreDestacado}
						maxFontSizeMultiplier={1.2}
					>
						{a.texto}
					</T>
				</Pressable>
			))}
			{onCerrar && (
				<Pressable
					onPress={onCerrar}
					hitSlop={10}
					style={s.cerrar}
					accessibilityRole="button"
					accessibilityLabel="Ahora no"
				>
					<Icono n="x" tam={18} color={C.sobreDestacado} />
				</Pressable>
			)}
		</Animated.View>
	);
}

/** Sube desde el menú al aparecer. */
function useLlega() {
	const anima = useContext(ConAnimaciones);
	const [paso] = useState(() => new Animated.Value(anima ? 0 : 1));
	useEffect(() => {
		const sube = Animated.timing(paso, {
			toValue: 1,
			duration: 320,
			easing: Easing.out(Easing.cubic),
			useNativeDriver: true,
		});
		sube.start();
		return () => sube.stop();
	}, [paso]);
	return {
		opacity: paso,
		transform: [{ translateY: paso.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
	};
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		detalle: { opacity: 0.8 },
		presionado: { opacity: 0.65 },
		franja: {
			position: 'absolute',
			left: LADO_FRANJA,
			right: LADO_FRANJA,
			flexDirection: 'row',
			alignItems: 'center',
			minHeight: 50,
			paddingLeft: 18,
			paddingRight: 6,
			paddingVertical: 4,
			borderRadius: 25,
			backgroundColor: C.destacado,
		},
		alta: {
			gap: 11,
			height: ALTO_FRANJA,
			paddingLeft: 13,
			paddingRight: 14,
			borderRadius: 34,
		},
		accion: { minHeight: 40, paddingHorizontal: 12, justifyContent: 'center' },
		boton: { paddingHorizontal: 16, borderRadius: 20, backgroundColor: C.sobreDestacado },
		fuerte: { backgroundColor: C.rojo },
		cerrar: { padding: 5 },
	})
);
