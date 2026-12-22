import { StyleSheet, View, type DimensionValue } from 'react-native';
import { colorLogo } from '../entrada/medidas';
import { Dibujo } from '../../diseno/Dibujo';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';

/** La primera lectura después de entrar: la forma de Inicio, todavía sin datos. */
export function Cargando() {
	const { modo, C, s } = useEstilos(estilos);
	const hueco = (width: DimensionValue, height: number, borderRadius: number, opacity = 1) => (
		<View style={[s.hueco, { width, height, borderRadius, opacity }]} />
	);
	return (
		<View style={s.pantalla} accessibilityLabel="Leyendo tus datos">
			<View style={s.fila}>
				{hueco(48, 48, 24)}
				<View style={s.renglones}>
					{hueco(140, 18, 9)}
					{hueco(100, 12, 6)}
				</View>
			</View>
			<View style={s.centro}>
				{hueco('100%', 218, 32)}
				<View style={s.mensaje}>
					<Dibujo n="logo" tam={62} color={colorLogo(C, modo)} />
					<T l="cuerpoFuerte" accessibilityLiveRegion="polite">
						Leyendo tus datos…
					</T>
				</View>
			</View>
			<View style={s.accesos}>
				{[0, 1, 2, 3].map((i) => (
					<View key={i} style={s.renglones}>
						{hueco(62, 62, 22)}
						{hueco(62, 10, 5)}
					</View>
				))}
			</View>
			<View style={s.renglones}>
				{hueco('100%', 62, 22)}
				{hueco('100%', 62, 22, 0.75)}
				{hueco('100%', 62, 22, 0.5)}
			</View>
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		pantalla: { flex: 1, paddingTop: 12, paddingHorizontal: 20, gap: 24, overflow: 'hidden' },
		fila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
		renglones: { gap: 8 },
		hueco: { backgroundColor: C.tarjeta },
		centro: { justifyContent: 'center' },
		mensaje: {
			...StyleSheet.absoluteFill,
			alignItems: 'center',
			justifyContent: 'center',
			gap: 14,
		},
		accesos: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12 },
	})
);
