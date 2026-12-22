import { Pressable, StyleSheet, View } from 'react-native';
import { Dibujo } from '../../diseno/Dibujo';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { cuando } from '../../upc/miupc';

/** Dice que lo que se ve es lo guardado y de cuándo es. */
export function AvisoSinInternet({
	comprobado,
	onReintentar,
}: {
	comprobado: number;
	onReintentar: () => void;
}) {
	const { s, titulo, texto, icono } = useAviso();
	return (
		<View style={s.aviso} accessibilityLiveRegion="polite">
			<Dibujo n="wifi-apagado" tam={25} color={icono} />
			<View style={s.todo}>
				<T l="cuerpoFuerte" color={titulo}>
					Sin internet
				</T>
				<T l="detalle" color={texto}>
					Ves lo guardado {cuando(comprobado)}
				</T>
			</View>
			<Pressable onPress={onReintentar} hitSlop={15} accessibilityRole="button">
				<T l="detalleFuerte" color={titulo}>
					Reintentar
				</T>
			</Pressable>
		</View>
	);
}

function useAviso() {
	const { modo, s } = useEstilos(estilos);
	const [icono, titulo, texto] = {
		claro: ['#8A4B00', '#5E3300', '#7A4300'],
		rojo: ['#FFFFFF', '#FFFFFF', '#FFFFFF'],
		oscuro: ['#FFC58A', '#FFE3C4', '#FFD9AE'],
		negro: ['#FFC58A', '#FFE3C4', '#FFD9AE'],
	}[modo];
	return { s, icono, titulo, texto };
}

const estilos = enModos((_, modo) =>
	StyleSheet.create({
		todo: { flex: 1 },
		aviso: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 12,
			minHeight: 62,
			paddingVertical: 10,
			paddingHorizontal: 16,
			borderRadius: 22,
			marginVertical: -8,
			backgroundColor: {
				claro: '#FCEBD5',
				rojo: 'rgba(60, 0, 14, 0.34)',
				oscuro: 'rgba(255, 190, 110, 0.15)',
				negro: '#1C1D22',
			}[modo],
		},
	})
);
