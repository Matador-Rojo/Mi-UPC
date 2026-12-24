import { useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Aro } from '../../diseno/Aro';
import { decir } from '../../diseno/AvisoBreve';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonos } from '../../diseno/tonos';
import { Cubo, useParte } from './Cubo';

/** Cuánto hay que mantenerlo presionado. */
const ESPERA = 1100;
const BOTON = 48;
const ARO = 62;

/** Borra todos los avisos solo si se mantiene presionado: un toque sin querer no borra nada. */
export function BotonBorrarTodo({ onBorrar }: { onBorrar: () => void }) {
	const { C, s } = useEstilos(estilos);
	const { cuadro } = useTonos()('alerta');
	const [avance] = useState(() => new Animated.Value(0));
	const [presionado, setPresionado] = useState(false);
	const [listo, setListo] = useState(false);
	const parte = useParte(avance, 1);

	// El aro es la cuenta de lo que falta, no un adorno: se mueve aunque las animaciones estén apagadas.
	const ir = (toValue: number, duration: number) =>
		Animated.timing(avance, {
			toValue,
			duration,
			easing: Easing.linear,
			useNativeDriver: false,
		});
	const presionar = () => {
		setPresionado(true);
		ir(1, ESPERA).start(({ finished }) => {
			if (!finished) return;
			setListo(true);
			onBorrar();
		});
	};
	const soltar = () => {
		setPresionado(false);
		if (listo) return;
		// También detiene la cuenta que estaba corriendo.
		ir(0, 180).start();
		decir('Mantenlo presionado para borrar todo.');
	};
	return (
		<View style={s.fila}>
			{presionado && !listo && (
				<T l="detalleFuerte" c="suave" maxFontSizeMultiplier={1.2}>
					No sueltes…
				</T>
			)}
			<Pressable
				onPressIn={presionar}
				onPressOut={soltar}
				disabled={listo}
				style={s.boton}
				accessibilityRole="button"
				accessibilityLabel="Borrar todos los avisos"
				// Con el lector de pantalla no se puede mantener presionado: ahí basta con activarlo.
				accessibilityActions={[{ name: 'activate' }]}
				onAccessibilityAction={onBorrar}
			>
				<Cubo
					tapa={avance.interpolate({ inputRange: [0, 0.9, 1], outputRange: [0, 0, 1] })}
					color={C.texto}
				/>
				<View style={s.aro}>
					<Aro tam={ARO} grosor={4} parte={parte} color={cuadro} via="transparent" />
				</View>
			</Pressable>
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		fila: { flexDirection: 'row', alignItems: 'center', gap: 16 },
		boton: {
			width: BOTON,
			height: BOTON,
			borderRadius: BOTON / 2,
			alignItems: 'center',
			justifyContent: 'center',
			backgroundColor: C.tarjeta,
		},
		aro: {
			position: 'absolute',
			left: (BOTON - ARO) / 2,
			top: (BOTON - ARO) / 2,
			pointerEvents: 'none',
		},
	})
);
