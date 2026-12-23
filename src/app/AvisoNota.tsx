import { useContext, useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConAnimaciones, rebote } from '../diseno/animacion';
import { CuadroCurso } from '../diseno/piezas';
import { enModos, useEstilos } from '../diseno/tema';
import { T } from '../diseno/Texto';
import { type NotaNueva } from '../upc/bandeja';

/** Si llega una nota con la app abierta, baja un aviso; al tocarlo se abre el curso. Las anteriores están en la campana. */
export function AvisoNota({
	notas,
	onAbrir,
}: {
	notas: NotaNueva[];
	onAbrir: (curso: string | null) => void;
}) {
	const [vista, setVista] = useState(notas[0]?.fecha);
	const nueva = notas[0];
	if (!nueva?.fecha || nueva.fecha === vista) return null;
	return (
		<Aviso
			key={nueva.fecha}
			nota={nueva}
			onAbrir={() => onAbrir(nueva.curso ?? null)}
			onFin={() => setVista(nueva.fecha)}
		/>
	);
}

function Aviso({
	nota,
	onAbrir,
	onFin,
}: {
	nota: NotaNueva;
	onAbrir: () => void;
	onFin: () => void;
}) {
	const { s } = useEstilos(estilos);
	const { top } = useSafeAreaInsets();
	const anima = useContext(ConAnimaciones);
	const [baja] = useState(() => new Animated.Value(0));
	useEffect(() => {
		const mover = (toValue: number, duration: number, delay = 0) =>
			Animated.timing(baja, {
				toValue,
				delay,
				duration: anima ? duration : 0,
				easing: toValue ? rebote : undefined,
				useNativeDriver: true,
			});
		const animacion = Animated.sequence([mover(1, 720), mover(0, 260, 4500)]);
		animacion.start(({ finished }) => finished && onFin());
		return () => animacion.stop();
		// Cada nota se anuncia una vez, aunque lleguen otros datos mientras tanto.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [baja]);
	return (
		<Animated.View
			style={[
				s.sitio,
				{
					top: top + 8,
					transform: [
						{
							translateY: baja.interpolate({
								inputRange: [0, 1],
								outputRange: [-160, 0],
							}),
						},
					],
				},
			]}
			accessibilityLiveRegion="polite"
		>
			<Pressable
				onPress={() => {
					onFin();
					onAbrir();
				}}
				style={s.aviso}
				accessibilityRole="button"
			>
				{!!nota.curso && <CuadroCurso curso={nota.curso} />}
				<View style={s.todo}>
					<T l="tarjeta" c="sobreDestacado">
						{nota.titulo}
					</T>
					<T l="detalle" c="sobreDestacado" numberOfLines={2}>
						{nota.texto}
					</T>
				</View>
			</Pressable>
		</Animated.View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		sitio: { position: 'absolute', left: 14, right: 14 },
		aviso: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 13,
			minHeight: 78,
			paddingVertical: 12,
			paddingHorizontal: 18,
			borderRadius: 26,
			backgroundColor: C.destacado,
			boxShadow: '0px 10px 28px rgba(8, 10, 30, 0.28)',
		},
	})
);
