import { Children, Fragment, useContext, useEffect, useState, type ReactNode } from 'react';
import {
	Animated,
	Pressable,
	StyleSheet,
	Switch,
	useWindowDimensions,
	View,
	type StyleProp,
	type ViewStyle,
} from 'react-native';
import { ConAnimaciones, suave } from './animacion';
import { Dibujo, type NombreDibujo } from './Dibujo';
import { Icono, type NombreIcono } from './Icono';
import { iconoDeCurso, nivelDeIngles } from './iconosCurso';
import { enModos, useColores, useEstilos, verdeCopiado } from './tema';
import { T } from './Texto';
import { useTonoCurso, useTonos, type NombreTono, type Tono } from './tonos';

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

/** El ícono del curso. `conNivel` es para donde no se ve su nombre: ahí Inglés muestra su número. */
export function SignoCurso({
	curso,
	color,
	tam,
	conNivel,
}: {
	curso: string;
	color: string;
	tam: number;
	conNivel?: boolean;
}) {
	const nivel = conNivel ? nivelDeIngles(curso) : null;
	const icono = <Icono n={iconoDeCurso(curso)} tam={tam} color={color} />;
	if (nivel === null) return icono;
	return (
		<View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
			{icono}
			<T l="chicoFuerte" color={color} maxFontSizeMultiplier={1}>
				{nivel}
			</T>
		</View>
	);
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
	onPress,
}: {
	icono?: NombreIcono;
	dibujo?: NombreDibujo;
	tono?: NombreTono | Tono;
	/** Reemplaza al cuadro con el ícono. */
	izquierda?: ReactNode;
	titulo: string;
	sub?: string | null;
	derecha?: ReactNode;
	/** Con un valor, la fila entera es un interruptor. */
	activo?: boolean;
	/** Lo que se ve al final cuando la fila se puede tocar. */
	alTocar?: NombreIcono;
	onPress?: () => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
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
		>
			{izquierda ??
				((icono || dibujo) && <CuadroIcono icono={icono} dibujo={dibujo} tono={tono} />)}
			<View style={s.todo}>
				<T l="cuerpoFuerte">{titulo}</T>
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

function Interruptor({ activo }: { activo: boolean }) {
	const { C } = useColores();
	return (
		<View pointerEvents="none" importantForAccessibility="no-hide-descendants">
			<Switch
				value={activo}
				trackColor={{ false: C.linea, true: C.boton }}
				thumbColor={activo ? C.sobreBoton : C.suave}
			/>
		</View>
	);
}

type TonoEtiqueta = 'gris' | 'bien' | 'ambar' | 'rojo';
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
	const { modo, C, s } = useEstilos(estilos);
	const [fondo, letra] = {
		gris: [C.linea, C.suave],
		bien: [C.bienSuave, C.bien],
		ambar: [C.ambarSuave, C.ambar],
		// Sobre Carmesí el rojo se pierde.
		rojo: modo === 'rojo' ? ['#FFFFFF', C.sobreBoton] : ['#E50A17', '#FFFFFF'],
	}[tono];
	return (
		<Pastilla texto={texto} fondo={fondo} letra={letra}>
			{visto && <View style={[s.check, { borderColor: letra }]} />}
		</Pastilla>
	);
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
/** Cuatro accesos en fila: el ícono y su nombre debajo. Con menos, los que hay no se estiran. */
export function Accesos({ accesos }: { accesos: AccesoRapido[] }) {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.accesos}>
			{accesos.map(({ icono, nombre, tono, onPress }) => (
				<Pressable
					key={nombre}
					onPress={onPress}
					style={({ pressed }) => [s.acceso, pressed && s.presionado]}
					accessibilityRole="button"
				>
					<CuadroIcono icono={icono} tono={tono} tam={62} />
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

const estilos = enModos((C) =>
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
			transform: [{ rotate: '45deg' }],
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
