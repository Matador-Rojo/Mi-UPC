import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { enModos, F, useEstilos } from './estilo';

type Boton = { text: string; style?: 'cancel' | 'destructive'; onPress?: () => void };
type Aviso = { titulo: string; texto: string; botones: Boton[] };

let mostrar: (aviso: Aviso) => void = () => {};

/** Reemplaza a `Alert.alert`: el aviso de Android sale siempre claro en Expo Go, aunque la app esté en oscuro. */
export const avisar = (
	titulo: string,
	texto: string,
	botones: Boton[] = [{ text: 'Cerrar', style: 'cancel' }]
) => mostrar({ titulo, texto, botones });

/** Dibuja los avisos de toda la app. Va una sola vez, en App.tsx. */
export function Avisos() {
	const { e, s } = useEstilos(estilos);
	const [aviso, setAviso] = useState<Aviso | null>(null);
	useEffect(() => {
		mostrar = setAviso;
		return () => {
			mostrar = () => {};
		};
	}, []);
	const cerrar = () => setAviso(null);

	if (!aviso) return null;
	return (
		<Modal
			transparent
			statusBarTranslucent
			navigationBarTranslucent
			animationType="fade"
			onRequestClose={cerrar}
		>
			<View style={s.velo}>
				<Pressable style={StyleSheet.absoluteFill} onPress={cerrar} accessible={false} />
				<View style={s.caja} accessibilityViewIsModal>
					<Text style={s.titulo} accessibilityRole="header">
						{aviso.titulo}
					</Text>
					<Text style={[e.texto, s.texto]}>{aviso.texto}</Text>
					<View style={s.botones}>
						{aviso.botones.map((b) => (
							<Pressable
								key={b.text}
								onPress={() => {
									cerrar();
									b.onPress?.();
								}}
								style={({ pressed }) => [s.boton, pressed && s.presionado]}
								accessibilityRole="button"
							>
								<Text style={[s.botonTexto, b.style === 'cancel' && s.cancelar]}>
									{b.text}
								</Text>
							</Pressable>
						))}
					</View>
				</View>
			</View>
		</Modal>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		velo: {
			flex: 1,
			backgroundColor: C.velo,
			alignItems: 'center',
			justifyContent: 'center',
			padding: 28,
		},
		caja: {
			width: '100%',
			maxWidth: 400,
			backgroundColor: C.tarjeta,
			borderRadius: 20,
			borderWidth: 1,
			borderColor: C.linea,
			paddingTop: 24,
			paddingHorizontal: 24,
			paddingBottom: 12,
		},
		titulo: { fontFamily: F.texto, fontSize: 20, fontWeight: '700', color: C.texto },
		texto: { lineHeight: 22, marginTop: 8, color: C.suave },
		botones: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			justifyContent: 'flex-end',
			gap: 4,
			marginTop: 14,
			marginRight: -12,
		},
		boton: { minHeight: 48, paddingHorizontal: 12, justifyContent: 'center' },
		botonTexto: { fontFamily: F.texto, fontSize: 15, fontWeight: '700', color: C.rojo },
		cancelar: { color: C.suave },
		presionado: { opacity: 0.6 },
	})
);
