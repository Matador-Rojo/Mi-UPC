import { Children, Fragment, useContext, useEffect, useState, type ReactNode } from 'react';
import {
	Animated,
	Pressable,
	StyleSheet,
	TextInput,
	useWindowDimensions,
	View,
	type StyleProp,
	type ViewStyle,
} from 'react-native';
import { ConAnimaciones, frena, rebote, suave } from './animacion';
import { Dibujo, type NombreDibujo } from './Dibujo';
import { Icono, type NombreIcono } from './Icono';
import { iconoDeCurso } from './iconosCurso';
import { L } from './letras';
import { enModos, useColores, useEstilos, verdeCopiado } from './tema';
import { T } from './Texto';
import { useTonoCurso, useTonos, type NombreTono, type Tono } from './tonos';

type Renglon = { x: number; y: number; width: number; height: number };

/** Botón de una acción. `principal` es la de la pantalla; `fuerte`, la segunda; `suave`, las demás. */
export function Boton({
	texto,
	icono,
	tipo = 'principal',
	chico,
	apagado,
	onPress,
}: {
	texto: string;
	icono?: NombreIcono;
	tipo?: 'principal' | 'fuerte' | 'suave';
	chico?: boolean;
	apagado?: boolean;
	onPress: () => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	const [fondo, letra, verde] = {
		principal: [C.boton, C.sobreBoton, C.sobreBoton],
		fuerte: [C.elegido, C.sobreElegido, modo === 'claro' ? '#7FEBC3' : '#08805F'],
		suave: [C.tarjeta, C.texto, verdeCopiado(C, modo)],
	}[tipo];
	return (
		<Pressable
			onPress={onPress}
			disabled={apagado}
			style={({ pressed }) => [
				s.boton,
				chico && s.botonChico,
				{ backgroundColor: fondo },
				(pressed || apagado) && s.presionado,
			]}
			accessibilityRole="button"
			accessibilityState={{ disabled: !!apagado }}
		>
			{icono && (
				<Icono
					n={icono}
					tam={chico ? 20 : 24}
					color={icono === 'check-circle' ? verde : letra}
				/>
			)}
			<T l={chico ? 'detalleFuerte' : 'boton'} color={letra} style={s.botonTexto}>
				{texto}
			</T>
		</Pressable>
	);
}

/** Botón redondo con un ícono; con `aviso` lleva un punto. */
export function Redondo({
	icono,
	etiqueta,
	aviso,
	onPress,
}: {
	icono: NombreIcono;
	etiqueta: string;
	aviso?: boolean;
	onPress: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	return (
		<Pressable
			onPress={onPress}
			style={({ pressed }) => [s.redondo, pressed && s.presionado]}
			accessibilityRole="button"
			accessibilityLabel={etiqueta}
		>
			<Icono n={icono} tam={24} color={C.texto} />
			{aviso && <View style={s.punto} />}
		</Pressable>
	);
}

/** Sección con título. A la derecha va una acción o cualquier otra cosa. */
export function Grupo({
	titulo,
	sub,
	accion,
	onAccion,
	derecha,
	children,
}: {
	titulo: string;
	/** En chico, al lado del título. */
	sub?: string;
	accion?: string;
	onAccion?: () => void;
	derecha?: ReactNode;
	children: ReactNode;
}) {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.grupo}>
			<View style={s.grupoFila}>
				<T l="seccion" style={s.todo} accessibilityRole="header">
					{titulo}
					{!!sub && (
						<T l="detalle" c="suave">
							{'   '}
							{sub}
						</T>
					)}
				</T>
				{!!accion && (
					<Pressable onPress={onAccion} hitSlop={15} accessibilityRole="button">
						<T l="detalleFuerte" c="enlace">
							{accion}
						</T>
					</Pressable>
				)}
				{derecha}
			</View>
			{children}
		</View>
	);
}

/** Campo para buscar en una lista, con su botón para borrar lo escrito. */
export function Buscador({
	valor,
	onCambio,
	pista,
	nombre,
}: {
	valor: string;
	onCambio: (v: string) => void;
	pista: string;
	/** Para el lector de pantalla. */
	nombre: string;
}) {
	const { C, s } = useEstilos(estilos);
	return (
		<View style={s.buscador}>
			<Icono n="magnifying-glass" tam={22} color={C.suave} />
			<TextInput
				style={s.buscadorTexto}
				value={valor}
				onChangeText={onCambio}
				placeholder={pista}
				placeholderTextColor={C.suave}
				autoCorrect={false}
				accessibilityLabel={nombre}
			/>
			{!!valor && (
				<Pressable
					onPress={() => onCambio('')}
					hitSlop={12}
					accessibilityRole="button"
					accessibilityLabel="Borrar la búsqueda"
				>
					<Icono n="x" tam={20} color={C.suave} />
				</Pressable>
			)}
		</View>
	);
}

/** Bloque que deja ver el degradado de atrás. */
export function Tarjeta({
	children,
	style,
}: {
	children: ReactNode;
	style?: StyleProp<ViewStyle>;
}) {
	const { s } = useEstilos(estilos);
	return <View style={[s.tarjeta, style]}>{children}</View>;
}

export function Linea() {
	const { s } = useEstilos(estilos);
	return <View style={s.linea} />;
}

/** Tarjeta con filas separadas por líneas. */
export function Lista({ children }: { children: ReactNode }) {
	const { s } = useEstilos(estilos);
	const filas = Children.toArray(children);
	return (
		<View style={s.lista}>
			{filas.map((fila, i) => (
				<Fragment key={i}>
					{i > 0 && <Linea />}
					{fila}
				</Fragment>
			))}
		</View>
	);
}

/** Cuadro con un ícono de color. */
export function CuadroIcono({
	icono,
	dibujo,
	tono,
	tam = 46,
}: {
	icono?: NombreIcono;
	dibujo?: NombreDibujo;
	tono: NombreTono | Tono;
	tam?: number;
}) {
	const { s } = useEstilos(estilos);
	const tonos = useTonos();
	const t = typeof tono === 'string' ? tonos(tono) : tono;
	const dentro = Math.round(tam * 0.5);
	return (
		<View
			style={[
				s.centro,
				{
					width: tam,
					height: tam,
					borderRadius: Math.round(tam * 0.35),
					backgroundColor: t.cuadro,
					borderWidth: 1,
					borderColor: t.borde,
				},
			]}
		>
			{icono ? (
				<Icono n={icono} tam={dentro} color={t.icono} />
			) : (
				dibujo && <Dibujo n={dibujo} tam={dentro} color={t.icono} />
			)}
		</View>
	);
}

/** El ícono del curso. */
export function SignoCurso({ curso, color, tam }: { curso: string; color: string; tam: number }) {
	return <Icono n={iconoDeCurso(curso)} tam={tam} color={color} />;
}

/** Cuadro lleno con el color del curso. */
export function CuadroCurso({ curso, tam = 46 }: { curso: string; tam?: number }) {
	const { s } = useEstilos(estilos);
	const tono = useTonoCurso()(curso);
	return (
		<View
			style={[
				s.centro,
				{
					width: tam,
					height: tam,
					borderRadius: Math.round(tam * 0.35),
					backgroundColor: tono.fuerte,
					borderWidth: 1,
					borderColor: tono.borde,
				},
			]}
		>
			<SignoCurso curso={curso} color={tono.sobreFuerte} tam={Math.round(tam * 0.55)} />
		</View>
	);
}

/** Fila de una lista. Con `onPress` es un botón y lleva flecha, salvo que `derecha` la reemplace. */
export function Fila({
	icono,
	dibujo,
	tono = 'indigo',
	izquierda,
	titulo,
	sub,
	derecha,
	activo,
	alTocar = 'caret-right',
	leida,
	borrable,
	onPress,
}: {
	icono?: NombreIcono;
	dibujo?: NombreDibujo;
	tono?: NombreTono | Tono;
	/** Reemplaza al cuadro con el ícono. */
	izquierda?: ReactNode;
	titulo: string;
	sub?: ReactNode;
	derecha?: ReactNode;
	/** Con un valor, la fila entera es un interruptor. */
	activo?: boolean;
	/** Lo que se ve al final cuando la fila se puede tocar. */
	alTocar?: NombreIcono;
	/** Ya se abrió: va en gris. */
	leida?: boolean;
	/** Se puede borrar jalándola: cuánto se tachó el título, de 0 a 1, y la misma acción para el lector de pantalla. */
	borrable?: { tachado: Animated.AnimatedInterpolation<number>; onBorrar: () => void };
	onPress?: () => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	const rojo = useTonos()('alerta').cuadro;
	const [renglones, setRenglones] = useState<Renglon[]>([]);
	const interruptor = activo !== undefined;
	// Con letra grande, lo de la derecha baja: al costado partiría las palabras del título.
	const abajo = useWindowDimensions().fontScale > 1.15 && !!derecha;
	return (
		<Pressable
			onPress={onPress}
			disabled={!onPress}
			style={({ pressed }) => [s.fila, pressed && s.presionado]}
			accessible
			accessibilityRole={interruptor ? 'switch' : onPress ? 'button' : undefined}
			accessibilityState={interruptor ? { checked: activo } : undefined}
			accessibilityActions={borrable && [{ name: 'borrar', label: 'Borrar aviso' }]}
			onAccessibilityAction={borrable?.onBorrar}
		>
			{izquierda ??
				((icono || dibujo) && <CuadroIcono icono={icono} dibujo={dibujo} tono={tono} />)}
			<View style={[s.todo, leida && s.leida]}>
				<View>
					<T
						l={leida ? 'cuerpo' : 'cuerpoFuerte'}
						c={leida ? 'suave' : 'texto'}
						onTextLayout={borrable && ((e) => setRenglones(e.nativeEvent.lines))}
					>
						{titulo}
					</T>
					{borrable &&
						renglones.map(({ x, y, width, height }, i) => (
							<Animated.View
								key={i}
								style={[
									s.tachado,
									{
										left: x,
										top: y + height / 2,
										width,
										backgroundColor: rojo,
										transform: [{ scaleX: borrable.tachado }],
									},
								]}
							/>
						))}
				</View>
				{!!sub && (
					<T l="detalle" c="suave" style={s.sub}>
						{sub}
					</T>
				)}
				{abajo && <View style={s.derechaAbajo}>{derecha}</View>}
			</View>
			{interruptor ? (
				<Interruptor activo={activo} />
			) : (
				(!abajo && derecha) ||
				(onPress && (
					<Icono
						n={alTocar}
						tam={alTocar === 'caret-right' ? 18 : 22}
						color={alTocar === 'check-circle' ? verdeCopiado(C, modo) : C.suave}
					/>
				))
			)}
		</Pressable>
	);
}

/** Interruptor propio: la perilla se estira mientras cruza. El toque lo recibe la fila entera. */
function Interruptor({ activo }: { activo: boolean }) {
	const { C, s } = useEstilos(estilos);
	const anima = useContext(ConAnimaciones);
	const [avance] = useState(() => new Animated.Value(activo ? 1 : 0));
	useEffect(() => {
		const cambio = Animated.timing(avance, {
			toValue: activo ? 1 : 0,
			duration: anima ? 300 : 0,
			easing: frena,
			useNativeDriver: true,
		});
		cambio.start();
		return () => cambio.stop();
	}, [activo, anima, avance]);
	return (
		<View
			style={[s.interruptor, { backgroundColor: C.linea }]}
			pointerEvents="none"
			importantForAccessibility="no-hide-descendants"
		>
			<Animated.View style={[s.encendido, { backgroundColor: C.boton, opacity: avance }]} />
			<Animated.View
				style={[
					s.perilla,
					{
						backgroundColor: activo ? C.sobreBoton : C.suave,
						transform: [
							{
								translateX: avance.interpolate({
									inputRange: [0, 1],
									outputRange: [0, 20],
								}),
							},
							{
								scaleX: avance.interpolate({
									inputRange: [0, 0.5, 1],
									outputRange: [1, 1.35, 1],
								}),
							},
						],
					},
				]}
			/>
		</View>
	);
}

type TonoEtiqueta = 'gris' | 'bien' | 'info' | 'ambar' | 'rojo';
/** Estado en una palabra. `visto` agrega el check de lo terminado. */
export function Etiqueta({
	texto,
	tono = 'gris',
	visto,
}: {
	texto: string;
	tono?: TonoEtiqueta;
	visto?: boolean;
}) {
	const { modo, C } = useColores();
	const [fondo, letra] = {
		gris: [C.linea, C.suave],
		bien: [C.bienSuave, C.bien],
		info: [C.infoSuave, C.info],
		ambar: [C.ambarSuave, C.ambar],
		// Sobre Carmesí el rojo se pierde.
		rojo: modo === 'rojo' ? ['#FFFFFF', C.sobreBoton] : ['#E50A17', '#FFFFFF'],
	}[tono];
	return (
		<Pastilla texto={texto} fondo={fondo} letra={letra}>
			{visto && <CheckDibujado color={letra} />}
		</Pastilla>
	);
}

/** El check se dibuja solo la primera vez que se ve. */
export function CheckDibujado({ color }: { color: string }) {
	const { s } = useEstilos(estilos);
	const avance = useAparece(420, 380);
	return (
		<Animated.View
			style={[
				s.check,
				{
					borderColor: color,
					opacity: avance.interpolate({
						inputRange: [0, 0.3, 1],
						outputRange: [0, 1, 1],
					}),
					transform: [{ rotate: '45deg' }, { scale: avance }],
				},
			]}
		/>
	);
}

/** De 0 a 1 una sola vez, al aparecer; sin animaciones, ya está en 1. */
export function useAparece(espera: number, duration: number) {
	const anima = useContext(ConAnimaciones);
	const [avance] = useState(() => new Animated.Value(anima ? 0 : 1));
	useEffect(() => {
		const cambio = Animated.timing(avance, {
			toValue: 1,
			delay: anima ? espera : 0,
			duration: anima ? duration : 0,
			easing: rebote,
			useNativeDriver: true,
		});
		cambio.start();
		return () => cambio.stop();
	}, [anima, avance, espera, duration]);
	return avance;
}

/** Etiqueta con colores sueltos, para lo que va sobre el color de un curso. */
export function Pastilla({
	texto,
	fondo,
	letra,
	children,
}: {
	texto: string;
	fondo: string;
	letra: string;
	children?: ReactNode;
}) {
	const { s } = useEstilos(estilos);
	return (
		<View style={[s.etiqueta, { backgroundColor: fondo }]}>
			{children}
			<T l="chicoFuerte" color={letra} maxFontSizeMultiplier={1.3}>
				{texto}
			</T>
		</View>
	);
}

/** Selector de una opción. Con `ancho` ocupa toda la fila. */
export function Segmentos<V extends string>({
	opciones,
	valor,
	etiqueta,
	ancho,
	onCambiar,
}: {
	opciones: readonly (readonly [V, string])[];
	valor: V;
	etiqueta: string;
	ancho?: boolean;
	onCambiar: (v: V) => void;
}) {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.segmentos} accessibilityRole="radiogroup" accessibilityLabel={etiqueta}>
			{opciones.map(([id, nombre]) => (
				<Pressable
					key={id}
					onPress={() => onCambiar(id)}
					hitSlop={{ top: 6, bottom: 6 }}
					style={[s.segmento, ancho && s.segmentoAncho, id === valor && s.segmentoActivo]}
					accessibilityRole="radio"
					accessibilityState={{ checked: id === valor }}
				>
					<T
						l={ancho ? 'detalleFuerte' : 'chicoFuerte'}
						c={id === valor ? 'sobreElegido' : 'suave'}
						numberOfLines={1}
						maxFontSizeMultiplier={1.2}
					>
						{nombre}
					</T>
				</Pressable>
			))}
		</View>
	);
}

type AccesoRapido = {
	icono: NombreIcono;
	nombre: string;
	tono: NombreTono;
	onPress: () => void;
};
/** Su ícono se hunde al tocarlo y vuelve con un rebote. */
function Acceso({ icono, nombre, tono, onPress }: AccesoRapido) {
	const { s } = useEstilos(estilos);
	const anima = useContext(ConAnimaciones);
	const [hundido] = useState(() => new Animated.Value(0));
	const mover = (toValue: number) =>
		Animated.timing(hundido, {
			toValue,
			duration: !anima ? 0 : toValue ? 90 : 520,
			easing: toValue ? frena : rebote,
			useNativeDriver: true,
		}).start();
	return (
		<Pressable
			onPress={onPress}
			onPressIn={() => mover(1)}
			onPressOut={() => mover(0)}
			style={s.acceso}
			accessibilityRole="button"
		>
			<Animated.View
				style={{
					transform: [
						{
							scale: hundido.interpolate({
								inputRange: [0, 1],
								outputRange: [1, 0.86],
							}),
						},
						{
							rotate: hundido.interpolate({
								inputRange: [0, 1],
								outputRange: ['0deg', '-7deg'],
							}),
						},
					],
				}}
			>
				<CuadroIcono icono={icono} tono={tono} tam={62} />
			</Animated.View>
			<T
				l="chicoFuerte"
				numberOfLines={2}
				style={s.accesoNombre}
				// Más grande partiría palabras como «Internacional».
				maxFontSizeMultiplier={1}
			>
				{nombre}
			</T>
		</Pressable>
	);
}

/** Cuatro accesos en fila: el ícono y su nombre debajo. Con menos, los que hay no se estiran. */
export function Accesos({ accesos }: { accesos: AccesoRapido[] }) {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.accesos}>
			{accesos.map((acceso) => (
				<Acceso key={acceso.nombre} {...acceso} />
			))}
			{Array.from({ length: 4 - accesos.length }, (_, i) => (
				<View key={i} style={s.acceso} />
			))}
		</View>
	);
}

/** Barra de avance de 0 a 1. Si cambia mientras la ves, se mueve hasta su sitio; con `desdeCero`, también al aparecer. */
export function Barra({
	parte,
	color,
	via,
	alto = 6,
	desdeCero,
	style,
}: {
	parte: number;
	color: string;
	via: string;
	alto?: number;
	desdeCero?: boolean;
	style?: StyleProp<ViewStyle>;
}) {
	const anima = useContext(ConAnimaciones);
	const hasta = Math.min(1, Math.max(0, parte));
	const [avance] = useState(() => new Animated.Value(desdeCero && anima ? 0 : hasta));
	useEffect(() => {
		// El ancho no lo mueve el motor nativo, pero así las puntas siguen redondas.
		const cambio = Animated.timing(avance, {
			toValue: hasta,
			delay: desdeCero ? 300 : 0,
			duration: anima ? 820 : 0,
			easing: suave,
			useNativeDriver: false,
		});
		cambio.start();
		return () => cambio.stop();
	}, [avance, hasta, anima, desdeCero]);
	return (
		<View style={[{ height: alto, borderRadius: alto / 2, backgroundColor: via }, style]}>
			<Animated.View
				style={{
					width: avance.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
					height: alto,
					borderRadius: alto / 2,
					backgroundColor: color,
				}}
			/>
		</View>
	);
}

/** Una línea cuando un dato no llegó o no hay nada. */
export function Vacio({ children }: { children: string }) {
	return <T c="suave">{children}</T>;
}

const estilos = enModos((C, modo) =>
	StyleSheet.create({
		todo: { flex: 1 },
		centro: { alignItems: 'center', justifyContent: 'center' },
		presionado: { opacity: 0.65 },
		boton: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: 10,
			minHeight: 58,
			paddingVertical: 10,
			paddingHorizontal: 20,
			borderRadius: 29,
		},
		botonChico: { minHeight: 48, gap: 8, borderRadius: 24, paddingHorizontal: 16 },
		botonTexto: { flexShrink: 1, textAlign: 'center' },
		redondo: {
			width: 48,
			height: 48,
			borderRadius: 24,
			alignItems: 'center',
			justifyContent: 'center',
			backgroundColor: C.tarjeta,
		},
		punto: {
			position: 'absolute',
			right: 12,
			top: 11,
			width: 10,
			height: 10,
			borderRadius: 5,
			backgroundColor: C.boton,
		},
		grupo: { gap: 12 },
		grupoFila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
		buscador: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 10,
			minHeight: 54,
			paddingHorizontal: 18,
			borderRadius: 27,
			backgroundColor: C.tarjeta,
		},
		buscadorTexto: { ...L.cuerpo, flex: 1, paddingVertical: 10, color: C.texto },
		tarjeta: {
			backgroundColor: C.tarjeta,
			borderRadius: 28,
			paddingVertical: 16,
			paddingHorizontal: 18,
		},
		lista: {
			backgroundColor: C.tarjeta,
			borderRadius: 28,
			paddingVertical: 4,
			paddingHorizontal: 18,
		},
		linea: { height: 1, backgroundColor: C.linea },
		fila: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 13,
			minHeight: 68,
			paddingVertical: 9,
		},
		sub: { marginTop: 1 },
		// En Carmesí el texto suave también es blanco: sin esto no se notaría.
		leida: { opacity: modo === 'rojo' ? 0.75 : 1 },
		tachado: {
			position: 'absolute',
			height: 2.5,
			borderRadius: 2,
			transformOrigin: 'left',
		},
		derechaAbajo: { alignItems: 'flex-start', marginTop: 6 },
		etiqueta: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 7,
			minHeight: 30,
			paddingHorizontal: 11,
			paddingVertical: 5,
			borderRadius: 15,
			maxWidth: 190,
		},
		// Dos bordes de un rectángulo girado hacen el check.
		check: {
			width: 7,
			height: 12,
			marginTop: -3,
			marginHorizontal: 2,
			borderRightWidth: 2.5,
			borderBottomWidth: 2.5,
		},
		interruptor: { width: 52, height: 32, borderRadius: 16, overflow: 'hidden' },
		encendido: { ...StyleSheet.absoluteFill },
		perilla: {
			position: 'absolute',
			left: 4,
			top: 4,
			width: 24,
			height: 24,
			borderRadius: 12,
		},
		segmentos: {
			flexDirection: 'row',
			backgroundColor: C.tarjeta,
			borderRadius: 24,
			padding: 4,
		},
		segmento: {
			minHeight: 38,
			paddingHorizontal: 12,
			borderRadius: 19,
			alignItems: 'center',
			justifyContent: 'center',
		},
		segmentoAncho: { flex: 1, paddingHorizontal: 4 },
		segmentoActivo: { backgroundColor: C.elegido },
		accesos: { flexDirection: 'row', justifyContent: 'space-between' },
		acceso: { flex: 1, alignItems: 'center', gap: 7 },
		accesoNombre: { textAlign: 'center' },
	})
);
