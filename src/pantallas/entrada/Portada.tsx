import { useContext, useState, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Entrada, suave, tramo } from '../../diseno/animacion';
import { Dibujo } from '../../diseno/Dibujo';
import { L } from '../../diseno/letras';
import { Boton } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { colorLogo, useMedidas } from './medidas';

const FRASE = ['TODA TU', 'VIDA EN', 'LA UPC'];

/** Lo primero que se ve sin sesión. */
export function Portada({
	aviso,
	cargando,
	onEntrar,
	onRecuperar,
	onActivar,
}: {
	aviso?: string;
	cargando: boolean;
	onEntrar: () => void;
	onRecuperar: () => void;
	onActivar: () => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	const { width, height, centro, esquina, grande } = useMedidas();
	const { bottom } = useSafeAreaInsets();
	/** Solo se mueve si se dibujó durante la entrada de la app; al cerrar sesión aparece quieta. */
	const enCurso = useContext(Entrada);
	const [reloj] = useState(enCurso);
	// En pantallas bajas o angostas la frase cede para que los botones se vean sin deslizar.
	const tam = Math.min(95, width * 0.231, height * 0.107);
	const alto = Math.round(tam * 0.853);
	const sube = (desde: number, children: ReactNode) => (
		<Animated.View
			style={
				reloj && {
					opacity: tramo(reloj, desde, 380, [0, 1]),
					transform: [{ translateY: tramo(reloj, desde, 380, [14, 0]) }],
				}
			}
		>
			{children}
		</Animated.View>
	);
	const enlace = (texto: string, onPress: () => void) => (
		<Pressable
			onPress={onPress}
			style={({ pressed }) => [s.enlace, pressed && s.presionado]}
			accessibilityRole="button"
		>
			<T l="cuerpoFuerte">{texto}</T>
		</Pressable>
	);
	const mitad = grande.lado / 2;
	return (
		<>
			<Animated.View
				style={[
					s.fijo,
					{ left: grande.izquierda, top: 14 },
					reloj && {
						opacity: tramo(reloj, 480, 560, [0, 1], (u) => u),
						transform: [
							{
								translateX: tramo(
									reloj,
									260,
									820,
									[centro.x - grande.izquierda - mitad, 0],
									suave
								),
							},
							{
								translateY: tramo(
									reloj,
									260,
									820,
									[centro.y - grande.arriba - mitad, 0],
									suave
								),
							},
							{
								scale: tramo(
									reloj,
									260,
									820,
									[centro.lado / grande.lado, 1],
									suave
								),
							},
						],
					},
				]}
			>
				<Dibujo n="marca" tam={grande.lado} color={C.marca} />
			</Animated.View>
			<ScrollView
				contentContainerStyle={[s.portada, { paddingBottom: bottom + 40 }]}
				showsVerticalScrollIndicator={false}
			>
				<View style={s.nombre}>
					{/* Durante la entrada, este logo es el que viaja por encima. */}
					<View style={{ opacity: enCurso ? 0 : 1 }}>
						<Dibujo n="logo" tam={esquina.lado} color={colorLogo(C, modo)} />
					</View>
					<Animated.View
						style={
							reloj && {
								opacity: tramo(reloj, 820, 320, [0, 1]),
								transform: [{ translateX: tramo(reloj, 820, 360, [-14, 0]) }],
							}
						}
					>
						<T l="bloque" maxFontSizeMultiplier={1.2}>
							Mi UPC
						</T>
					</Animated.View>
				</View>
				<View style={s.abajo}>
					<View
						accessible
						accessibilityRole="header"
						accessibilityLabel="Toda tu vida en la UPC"
					>
						{FRASE.map((renglon, i) => (
							<View key={renglon} style={{ height: alto, overflow: 'hidden' }}>
								<Animated.View
									style={
										reloj && {
											transform: [
												{
													translateY: tramo(reloj, 760 + 95 * i, 560, [
														alto * 1.06,
														0,
													]),
												},
											],
										}
									}
								>
									<T
										style={{ ...L.nota, fontSize: tam, lineHeight: alto }}
										maxFontSizeMultiplier={1}
										numberOfLines={1}
									>
										{renglon}
									</T>
								</Animated.View>
							</View>
						))}
					</View>
					{sube(
						1120,
						<T c="suave" style={s.lema}>
							En un solo lugar, con tu cuenta institucional.
						</T>
					)}
					{!!aviso && (
						<View style={s.error} accessibilityLiveRegion="polite">
							<T l="cuerpoFuerte">{aviso}</T>
						</View>
					)}
					{sube(
						1200,
						<Boton
							texto={cargando ? 'Cargando tus datos…' : 'Iniciar sesión'}
							apagado={cargando}
							onPress={onEntrar}
						/>
					)}
					{sube(
						1280,
						<View style={s.enlaces}>
							{enlace('Olvidé mi contraseña', onRecuperar)}
							{enlace('Activa tu cuenta aquí', onActivar)}
						</View>
					)}
				</View>
			</ScrollView>
		</>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		fijo: { position: 'absolute', pointerEvents: 'none' },
		presionado: { opacity: 0.6 },
		portada: {
			flexGrow: 1,
			justifyContent: 'space-between',
			gap: 32,
			paddingTop: 22,
			paddingHorizontal: 24,
		},
		nombre: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 46 },
		abajo: { gap: 0 },
		lema: { fontSize: 18.5, lineHeight: 25, maxWidth: 330, marginTop: 14, marginBottom: 28 },
		error: {
			backgroundColor: C.tarjeta,
			borderRadius: 20,
			paddingVertical: 14,
			paddingHorizontal: 18,
			marginBottom: 14,
		},
		enlaces: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			justifyContent: 'space-between',
			columnGap: 16,
			marginTop: 14,
		},
		enlace: { minHeight: 48, justifyContent: 'center' },
	})
);
