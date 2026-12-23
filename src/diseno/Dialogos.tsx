import { useSyncExternalStore, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Icono } from './Icono';
import { enModos, useEstilos } from './tema';
import { T } from './Texto';

type Accion = {
	text: string;
	/** `cancel` va como texto; las demás, como botón. */
	style?: 'cancel' | 'destructive';
	/** Para elegir una entre varias: si es la de ahora. */
	elegida?: boolean;
	onPress?: () => void;
};
type Opciones = {
	/** Solo se cierra con sus botones, ni tocando afuera ni con atrás. */
	fijo?: boolean;
	/** Dibujo sobre el título. */
	arriba?: ReactNode;
};
type Aviso = Opciones & { titulo: string; texto: string; botones: Accion[] };

// Vive fuera del componente: al abrir la app se puede avisar antes de que `Dialogos` esté en pantalla.
let actual: Aviso | null = null;
let alCambiar = () => {};
const poner = (aviso: Aviso | null) => {
	actual = aviso;
	alCambiar();
};
const suscribir = (cambio: () => void) => {
	alCambiar = cambio;
	return () => {
		alCambiar = () => {};
	};
};

/** Reemplaza a `Alert.alert`, que no sigue el tema de la app. */
export const avisar = (
	titulo: string,
	texto: string,
	botones: Accion[] = [{ text: 'Entendido' }],
	opciones: Opciones = {}
) => poner({ titulo, texto, botones, ...opciones });

/** Dibuja las ventanas de aviso de toda la app. Va una sola vez, en `Aplicacion.tsx`. */
export function Dialogos() {
	const { modo, C, s } = useEstilos(estilos);
	const aviso = useSyncExternalStore(suscribir, () => actual);
	const cerrar = () => poner(null);

	if (!aviso) return null;
	const cerrarFuera = aviso.fijo ? () => {} : cerrar;
	// En Carmesí la ventana es blanca, así que el botón y las letras son los de fondo claro.
	const deElegir = aviso.botones.some((b) => b.elegida !== undefined);
	const [texto, suave] = deElegir
		? [C.sobreDestacado, C.sobreDestacado]
		: modo === 'rojo'
			? ['#14183A', '#4A5072']
			: [C.texto, C.suave];
	const [boton, sobreBoton] = modo === 'rojo' ? [C.rojo, '#FFFFFF'] : [C.boton, C.sobreBoton];
	const centro = aviso.arriba ? s.centro : null;
	// Lo que se cancela va siempre al final.
	const botones = [
		...aviso.botones.filter((b) => b.style !== 'cancel'),
		...aviso.botones.filter((b) => b.style === 'cancel'),
	];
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
				<View
					style={[s.caja, deElegir && modo !== 'negro' && C.destacado]}
					accessibilityViewIsModal
				>
					{aviso.arriba && <View style={s.arriba}>{aviso.arriba}</View>}
					<T l="seccion" color={texto} style={centro} accessibilityRole="header">
						{aviso.titulo}
					</T>
					<ScrollView style={s.cuerpo}>
						<T color={suave} style={centro}>
							{aviso.texto}
						</T>
					</ScrollView>
					<View style={[s.botones, deElegir && s.opciones]}>
						{botones.map((b) => {
							if (deElegir)
								return (
									<Pressable
										key={b.text}
										onPress={() => {
											cerrar();
											b.onPress?.();
										}}
										style={({ pressed }) => [
											s.boton,
											s.opcion,
											b.elegida && s.elegida,
											pressed && s.presionado,
										]}
										accessibilityRole="radio"
										accessibilityState={{ checked: b.elegida }}
									>
										<T
											l="cuerpoFuerte"
											color={b.elegida ? C.menu.textoAbierta : texto}
											style={s.nombre}
										>
											{b.text}
										</T>
										{b.elegida && (
											<Icono
												n="check-circle"
												tam={26}
												relleno
												color={C.menu.iconoAbierta}
											/>
										)}
									</Pressable>
								);
							const lleno = b.style !== 'cancel';
							return (
								<Pressable
									key={b.text}
									onPress={() => {
										cerrar();
										b.onPress?.();
									}}
									style={({ pressed }) => [
										s.boton,
										lleno && { backgroundColor: boton },
										pressed && s.presionado,
									]}
									accessibilityRole="button"
								>
									<T
										l="cuerpoFuerte"
										color={lleno ? sobreBoton : texto}
										style={s.centro}
									>
										{b.text}
									</T>
								</Pressable>
							);
						})}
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
			padding: 24,
		},
		caja: {
			width: '100%',
			maxWidth: 400,
			maxHeight: '85%',
			backgroundColor: C.ventana,
			borderRadius: 32,
			paddingTop: 26,
			paddingHorizontal: 22,
			paddingBottom: 16,
		},
		arriba: { alignItems: 'center', marginBottom: 16 },
		centro: { textAlign: 'center' },
		cuerpo: { flexGrow: 0, marginTop: 6 },
		botones: { marginTop: 20, gap: 12 },
		boton: {
			minHeight: 52,
			borderRadius: 26,
			paddingHorizontal: 18,
			paddingVertical: 8,
			alignItems: 'center',
			justifyContent: 'center',
		},
		opciones: { gap: 4, marginHorizontal: -8 },
		// Como la barra de abajo: solo la elegida lleva fondo.
		opcion: {
			flexDirection: 'row',
			justifyContent: 'space-between',
		},
		elegida: { backgroundColor: C.menu.abierta },
		nombre: { flex: 1 },
		presionado: { opacity: 0.6 },
	})
);
