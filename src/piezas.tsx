import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
	BackHandler,
	Pressable,
	RefreshControl,
	ScrollView,
	StyleSheet,
	Switch,
	Text,
	View,
	type StyleProp,
	type TextProps,
	type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { enFrase, enNombre } from './ciclo';
import { enModos, L, useEstilos } from './estilo';
import { Icono, type NombreIcono } from './Icono';
import { cuando, type Clase } from './miupc';

type Tinta = 'texto' | 'suave' | 'rojo' | 'clase' | 'ambar' | 'bien' | 'sobreBoton' | 'tarjeta';

/** Texto con las letras del diseño: `l` es el tamaño y `c`, el color. */
export function T({
	l = 'cuerpo',
	c = 'texto',
	style,
	...resto
}: TextProps & { l?: keyof typeof L; c?: Tinta }) {
	const { C } = useEstilos(estilos);
	return <Text {...resto} style={[L[l], { color: C[c] }, style]} />;
}

/** Degradado de borde a borde: sale de la zona segura para cubrir también la barra de estado y la de navegación. */
export function FondoAtmosferico() {
	const { C } = useEstilos(estilos);
	const { top, bottom } = useSafeAreaInsets();
	return (
		<LinearGradient
			colors={C.atmDegradado}
			locations={[0, 0.48, 1]}
			start={{ x: 0.1, y: 0 }}
			end={{ x: 0.9, y: 1 }}
			style={{ position: 'absolute', left: 0, right: 0, top: -top, bottom: -bottom }}
			pointerEvents="none"
		/>
	);
}

/** Estado de lo que se lee de Mi UPC, igual para todas las pantallas. */
export type Refresco = { cargando: boolean; comprobado: number; onRefrescar: () => void };

/** Pantalla del menú: título, contenido y, al final, cuándo se actualizó. Se actualiza también deslizando hacia abajo. */
export function Pantalla({
	titulo,
	sub,
	derecha,
	refresco,
	children,
}: {
	titulo: string;
	sub?: string;
	derecha?: ReactNode;
	refresco: Refresco;
	children: ReactNode;
}) {
	const { C, s } = useEstilos(estilos);
	const { cargando, comprobado, onRefrescar } = refresco;
	// El círculo sale solo si el alumno deslizó; las actualizaciones automáticas no interrumpen.
	const [tirado, setTirado] = useState<number | null>(null);
	return (
		<ScrollView
			contentContainerStyle={s.contenido}
			keyboardShouldPersistTaps="handled"
			refreshControl={
				<RefreshControl
					refreshing={cargando && tirado === comprobado}
					onRefresh={() => {
						setTirado(comprobado);
						onRefrescar();
					}}
					colors={[C.rojo]}
					tintColor={C.rojo}
					progressBackgroundColor={C.tarjeta}
				/>
			}
		>
			<View style={s.encabezado}>
				<View style={[s.todo, s.g2]}>
					<T l="pantalla" accessibilityRole="header">
						{titulo}
					</T>
					{!!sub && <T c="suave">{sub}</T>}
				</View>
				{derecha}
			</View>
			{children}
			<Pressable
				onPress={onRefrescar}
				disabled={cargando}
				style={s.actualizado}
				accessibilityRole="button"
				accessibilityLabel={`Actualizado ${cuando(comprobado)}. Actualizar`}
			>
				<T l="detalle" c="suave">
					{cargando ? 'Actualizando…' : `Actualizado ${cuando(comprobado)}`}
				</T>
			</Pressable>
		</ScrollView>
	);
}

/** Título con su botón para volver, que también atiende el botón atrás de Android. `chico` es para nombres largos y páginas. */
export function Encabezado({
	titulo,
	sub,
	chico,
	onVolver,
}: {
	titulo: string;
	sub?: string;
	chico?: boolean;
	onVolver: () => void;
}) {
	const { s } = useEstilos(estilos);
	const volver = useRef(onVolver);
	useEffect(() => {
		volver.current = onVolver;
	});
	useEffect(() => {
		const atras = BackHandler.addEventListener('hardwareBackPress', () => {
			volver.current();
			return true;
		});
		return () => atras.remove();
	}, []);
	return (
		<View style={s.encabezadoSub}>
			<Circulo icono="arrow-left" etiqueta="Volver" onPress={onVolver} />
			<View style={s.todo}>
				<T
					l={chico ? 'seccion' : 'pantalla'}
					numberOfLines={chico ? 2 : undefined}
					accessibilityRole="header"
				>
					{titulo}
				</T>
				{!!sub && (
					<T l="detalle" c="suave" numberOfLines={1}>
						{sub}
					</T>
				)}
			</View>
		</View>
	);
}

/** Pantalla que se abre encima. */
export function Subpantalla({
	titulo,
	onVolver,
	children,
}: {
	titulo: string;
	onVolver: () => void;
	children: ReactNode;
}) {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.todo}>
			<FondoAtmosferico />
			<Encabezado titulo={titulo} onVolver={onVolver} />
			<ScrollView contentContainerStyle={s.contenidoSub}>{children}</ScrollView>
		</View>
	);
}

/** Botón redondo con un ícono. */
export function Circulo({
	icono,
	etiqueta,
	marca,
	onPress,
}: {
	icono: NombreIcono;
	etiqueta: string;
	/** Punto rojo de pendientes. */
	marca?: boolean;
	onPress: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	return (
		<Pressable
			onPress={onPress}
			style={({ pressed }) => [s.circulo, pressed && s.presionado]}
			accessibilityRole="button"
			accessibilityLabel={etiqueta}
		>
			<Icono n={icono} tam={24} color={C.texto} />
			{marca && <View style={s.punto} />}
		</Pressable>
	);
}

/** Sección con título. A la derecha va una acción en rojo o cualquier otra cosa. */
export function Grupo({
	titulo,
	accion,
	onAccion,
	derecha,
	children,
}: {
	titulo: string;
	accion?: string;
	onAccion?: () => void;
	derecha?: ReactNode;
	children: ReactNode;
}) {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.g12}>
			<View style={s.grupoFila}>
				<T l="seccion" style={s.todo} accessibilityRole="header">
					{titulo}
				</T>
				{!!accion && (
					<Pressable onPress={onAccion} hitSlop={15} accessibilityRole="button">
						<T l="detalleFuerte" c="rojo">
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

/** Tarjeta con filas separadas por líneas. */
export function Lista({ children }: { children: ReactNode }) {
	const { s } = useEstilos(estilos);
	return <View style={[s.tarjeta, s.lista]}>{children}</View>;
}

export function Linea() {
	const { s } = useEstilos(estilos);
	return <View style={s.linea} />;
}

/** Fila de una lista. Con `onPress` es un botón y lleva flecha, salvo que `derecha` la reemplace. */
export function Fila({
	icono,
	tinta = 'suave',
	titulo,
	sub,
	derecha,
	activo,
	primera,
	onPress,
}: {
	icono?: NombreIcono;
	tinta?: 'suave' | 'rojo';
	titulo: string;
	sub?: string | null;
	derecha?: ReactNode;
	/** Con un valor, la fila entera es un interruptor. */
	activo?: boolean;
	primera?: boolean;
	onPress?: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const interruptor = activo !== undefined;
	return (
		<>
			{!primera && <Linea />}
			<Pressable
				onPress={onPress}
				disabled={!onPress}
				style={({ pressed }) => [s.fila, pressed && s.presionado]}
				accessible
				accessibilityRole={interruptor ? 'switch' : onPress ? 'button' : undefined}
				accessibilityState={interruptor ? { checked: activo } : undefined}
			>
				{icono && (
					<View style={s.recuadro}>
						<Icono n={icono} color={C[tinta]} />
					</View>
				)}
				<View style={[s.todo, s.g2]}>
					<T l="cuerpoFuerte">{titulo}</T>
					{!!sub && (
						<T l="detalle" c="suave">
							{sub}
						</T>
					)}
				</View>
				{interruptor ? (
					<View pointerEvents="none" importantForAccessibility="no-hide-descendants">
						<Switch
							value={activo}
							trackColor={{ false: C.linea, true: C.boton }}
							thumbColor={C.sobreBoton}
						/>
					</View>
				) : (
					(derecha ?? (onPress && <Icono n="caret-right" tam={18} color={C.suave} />))
				)}
			</Pressable>
		</>
	);
}

/** Fila con la hora a la izquierda, en letra de reloj. */
export function FilaHora({
	horas,
	titulo,
	sub,
	terminada,
	etiqueta,
	primera,
	onPress,
}: {
	horas: string[];
	titulo: string;
	sub: string;
	terminada?: boolean;
	etiqueta?: ReactNode;
	primera?: boolean;
	onPress?: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	return (
		<>
			{!primera && <Linea />}
			<Pressable
				onPress={onPress}
				disabled={!onPress}
				style={({ pressed }) => [s.fila, pressed && s.presionado]}
				accessibilityRole={onPress ? 'button' : undefined}
			>
				<View style={[s.horas, s.g2]}>
					{horas.map((h, i) => (
						<T key={h} l="hora" c={terminada || i ? 'suave' : 'texto'}>
							{h}
						</T>
					))}
				</View>
				<View style={[s.todo, s.g2]}>
					<T l="cuerpoFuerte" c={terminada ? 'suave' : 'texto'}>
						{titulo}
					</T>
					<T l="detalle" c="suave">
						{sub}
					</T>
				</View>
				{(!terminada && etiqueta) || (
					<Icono
						n={terminada ? 'check-circle' : 'caret-right'}
						tam={terminada ? 20 : 18}
						color={C.suave}
					/>
				)}
			</Pressable>
		</>
	);
}

export function Etiqueta({
	texto,
	tono = 'suave',
}: {
	texto: string;
	tono?: 'suave' | 'bien' | 'ambar' | 'rojo';
}) {
	const { s } = useEstilos(estilos);
	return (
		<View
			style={[
				s.etiqueta,
				tono === 'bien' && s.bien,
				tono === 'ambar' && s.ambar,
				tono === 'rojo' && s.rojo,
			]}
		>
			<T l="detalleFuerte" c={tono}>
				{texto}
			</T>
		</View>
	);
}

/** Selector. Con `ancho` ocupa toda la fila. */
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
					hitSlop={{ top: 8, bottom: 8 }}
					style={[s.segmento, ancho && s.segmentoAncho, id === valor && s.segmentoActivo]}
					accessibilityRole="radio"
					accessibilityState={{ checked: id === valor }}
				>
					<T
						l="detalleFuerte"
						c={id === valor ? 'texto' : 'suave'}
						numberOfLines={1}
						maxFontSizeMultiplier={1.3}
					>
						{nombre}
					</T>
				</Pressable>
			))}
		</View>
	);
}

/** Cuadro con el ícono arriba y el nombre abajo. */
export function Cuadro({
	icono,
	nombre,
	onPress,
}: {
	icono: NombreIcono;
	nombre: string;
	onPress: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	return (
		<Pressable
			onPress={onPress}
			style={({ pressed }) => [s.cuadro, pressed && s.presionado]}
			accessibilityRole="button"
		>
			<Icono n={icono} tam={26} color={C.rojo} />
			<T l="detalleFuerte" maxFontSizeMultiplier={1.1}>
				{nombre}
			</T>
		</Pressable>
	);
}

/** Lo que se ve cuando un dato no llegó o no hay nada. */
export function Vacio({ children }: { children: string }) {
	return (
		<Tarjeta>
			<T c="suave">{children}</T>
		</Tarjeta>
	);
}

const legible = (v: string) => enNombre(v.replace(/^(campus|sede)\s+/i, ''));
export const sedeEn = (campus: string) => legible(campus);
/** "A-304, Monterrico", o "Virtual" si no tiene aula. */
export const lugarDe = (c: Clase) =>
	c.aula
		? [c.aula, c.campus && legible(c.campus)].filter(Boolean).join(', ')
		: c.modalidad
			? enFrase(c.modalidad)
			: 'Sin aula asignada';

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		g2: { gap: 2 },
		g12: { gap: 12 },
		presionado: { opacity: 0.65 },
		/** Abajo deja sitio para el carné que asoma del menú. */
		contenido: { paddingTop: 12, paddingHorizontal: 16, paddingBottom: 40, gap: 24 },
		contenidoSub: { paddingTop: 12, paddingHorizontal: 16, paddingBottom: 32, gap: 24 },
		encabezado: { flexDirection: 'row', alignItems: 'center', gap: 8 },
		encabezadoSub: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 12,
			paddingTop: 12,
			paddingBottom: 12,
			paddingHorizontal: 16,
		},
		actualizado: {
			alignSelf: 'center',
			minHeight: 48,
			justifyContent: 'center',
			marginTop: -12,
		},
		circulo: {
			width: 48,
			height: 48,
			borderRadius: 24,
			alignItems: 'center',
			justifyContent: 'center',
			borderWidth: 1,
			borderColor: C.linea,
			backgroundColor: C.tarjeta,
		},
		punto: {
			position: 'absolute',
			top: 11,
			right: 12,
			width: 9,
			height: 9,
			borderRadius: 5,
			borderWidth: 1.5,
			borderColor: C.tarjeta,
			backgroundColor: C.rojo,
		},
		grupoFila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
		tarjeta: {
			backgroundColor: C.tarjeta,
			borderRadius: 16,
			borderWidth: 1,
			borderColor: C.linea,
			padding: 16,
			gap: 12,
		},
		lista: { paddingVertical: 4, gap: 0 },
		linea: { height: 1, backgroundColor: C.linea },
		fila: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 12,
			minHeight: 60,
			paddingVertical: 12,
		},
		recuadro: {
			width: 40,
			height: 40,
			borderRadius: 12,
			backgroundColor: C.recuadro,
			alignItems: 'center',
			justifyContent: 'center',
		},
		horas: { minWidth: 52 },
		etiqueta: {
			paddingVertical: 4,
			paddingHorizontal: 10,
			borderRadius: 8,
			maxWidth: 180,
			backgroundColor: C.recuadro,
		},
		bien: { backgroundColor: C.bienSuave },
		ambar: { backgroundColor: C.ambarSuave },
		rojo: { backgroundColor: C.rojoSuave },
		segmentos: {
			flexDirection: 'row',
			backgroundColor: C.lila,
			borderRadius: 14,
			padding: 4,
		},
		segmento: {
			paddingVertical: 8,
			paddingHorizontal: 14,
			borderRadius: 10,
			alignItems: 'center',
			justifyContent: 'center',
		},
		segmentoAncho: { flex: 1, paddingVertical: 11, paddingHorizontal: 4 },
		segmentoActivo: { backgroundColor: C.elegido },
		cuadro: {
			flex: 1,
			minHeight: 102,
			paddingVertical: 14,
			paddingHorizontal: 12,
			gap: 10,
			justifyContent: 'space-between',
			borderRadius: 16,
			borderWidth: 1,
			borderColor: C.linea,
			backgroundColor: C.tarjeta,
		},
	})
);
