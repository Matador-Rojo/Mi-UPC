import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { enModos, L, useEstilos } from './estilo';

type Boton = { text: string; style?: 'cancel' | 'destructive'; onPress?: () => void };
type Punto = { titulo: string; texto: string };
/** `fijo`: solo se cierra con sus botones, ni tocando afuera ni con atrás. */
type Opciones = { fijo?: boolean; puntos?: Punto[] };
type Aviso = Opciones & { titulo: string; texto: string; botones: Boton[] };

let mostrar: (aviso: Aviso) => void = () => {};

/** Reemplaza a `Alert.alert`: el aviso de Android sale siempre claro en Expo Go, aunque la app esté en oscuro. */
export const avisar = (
	titulo: string,
	texto: string,
	botones: Boton[] = [{ text: 'Cerrar', style: 'cancel' }],
	opciones: Opciones = {}
) => mostrar({ titulo, texto, botones, ...opciones });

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
	const cerrarFuera = aviso.fijo ? () => {} : cerrar;
	return (
		<Modal
			transparent
			statusBarTranslucent
			navigationBarTranslucent
			animationType="fade"
			onRequestClose={cerrarFuera}
		>
			<View style={s.velo}>
				<Pressable
					style={StyleSheet.absoluteFill}
					onPress={cerrarFuera}
					accessible={false}
				/>
				<View style={s.caja} accessibilityViewIsModal>
					<Text style={s.titulo} accessibilityRole="header">
						{aviso.titulo}
					</Text>
					<ScrollView style={s.cuerpo}>
						<Text style={[e.texto, s.texto]}>{aviso.texto}</Text>
						{aviso.puntos?.map((p, i) => (
							<Text key={i} style={[e.texto, s.texto]}>
								{'• '}
								{!!p.titulo && <Text style={s.fuerte}>{p.titulo} </Text>}
								{p.texto}
							</Text>
						))}
					</ScrollView>
					<View style={[s.botones, aviso.botones.length > 3 && s.columna]}>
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
			maxHeight: '85%',
			paddingTop: 24,
			paddingHorizontal: 24,
			paddingBottom: 12,
		},
		titulo: { ...L.seccion, fontSize: 20, lineHeight: 26, color: C.texto },
		cuerpo: { flexGrow: 0 },
		texto: { ...L.cuerpo, marginTop: 8, color: C.suave },
		fuerte: { fontWeight: '700', color: C.texto },
		botones: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			justifyContent: 'flex-end',
			gap: 4,
			marginTop: 14,
			marginRight: -12,
		},
		boton: { minHeight: 48, paddingHorizontal: 12, justifyContent: 'center' },
		columna: { flexDirection: 'column', marginHorizontal: -12 },
		botonTexto: { ...L.cuerpoFuerte, color: C.rojo },
		cancelar: { color: C.suave },
		presionado: { opacity: 0.6 },
	})
);
