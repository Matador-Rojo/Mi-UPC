import {
	createContext,
	useContext,
	useEffect,
	useRef,
	type ComponentRef,
	type ReactNode,
} from 'react';
import {
	BackHandler,
	KeyboardAvoidingView,
	ScrollView,
	StyleSheet,
	TextInput,
	View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cascada, SEPARACION } from './Cascada';
import { useDesplazable } from './foco';
import { ESPACIO_MENU } from './Menu';
import { Redondo } from './piezas';
import { ConRecarga } from './Recarga';
import { enModos, useEstilos } from './tema';
import { T } from './Texto';

/** Estado de lo que se lee de Mi UPC, igual para todas las pantallas. */
export type Refresco = {
	cargando: boolean;
	comprobado: number;
	onRefrescar: () => void;
};
/** Lo que ocupa un mensaje sobre el menú, para que las pantallas terminen antes. */
export const AltoMensaje = createContext(0);

/** Pantalla del menú: título y contenido. Se actualiza deslizando hacia abajo. */
export function Pantalla({
	titulo,
	derecha,
	cabeza,
	refresco,
	children,
}: {
	titulo?: string;
	derecha?: ReactNode;
	/** Reemplaza al título. */
	cabeza?: ReactNode;
	refresco: Refresco;
	children: ReactNode;
}) {
	const { s } = useEstilos(estilos);
	const abajo = useSafeAreaInsets().bottom + ESPACIO_MENU + 24 + useContext(AltoMensaje);
	const { cargando, onRefrescar } = refresco;
	return (
		<ConRecarga cargando={cargando} abajo={abajo} onRecargar={onRefrescar}>
			<View style={s.contenido}>
				<Cascada deLado>
					{cabeza ?? (
						<View style={s.titulo}>
							<T l="pantalla" style={s.todo} accessibilityRole="header">
								{titulo}
							</T>
							{derecha}
						</View>
					)}
					{children}
				</Cascada>
			</View>
		</ConRecarga>
	);
}

/** Título con su botón para volver, que también atiende el botón atrás de Android. */
export function Encabezado({
	titulo,
	sub,
	derecha,
	onVolver,
}: {
	titulo: string;
	sub?: string;
	derecha?: ReactNode;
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
		<View style={s.encabezado}>
			<Redondo icono="arrow-left" etiqueta="Volver" onPress={onVolver} />
			<View style={s.todo}>
				<T
					l={sub || titulo.length > 22 ? 'seccion' : 'bloque'}
					numberOfLines={2}
					maxFontSizeMultiplier={1.3}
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
			{derecha}
		</View>
	);
}

/** Pantalla que se abre encima, sin menú. */
export function Subpantalla({
	titulo,
	sub,
	derecha,
	conHeroe,
	pie,
	onVolver,
	children,
}: {
	titulo: string;
	sub?: string;
	derecha?: ReactNode;
	/** El primer bloque crece desde donde lo tocaste, y los demás lo esperan. */
	conHeroe?: boolean;
	/** Queda fijo abajo mientras lo demás se desliza. */
	pie?: ReactNode;
	onVolver: () => void;
	children: ReactNode;
}) {
	const { s } = useEstilos(estilos);
	const { bottom } = useSafeAreaInsets();
	const lista = useRef<ComponentRef<typeof ScrollView>>(null);
	useDesplazable(lista);
	return (
		<>
			<Encabezado titulo={titulo} sub={sub} derecha={derecha} onVolver={onVolver} />
			{/* Android no encoge la pantalla al salir el teclado: sin esto taparía lo último. */}
			<KeyboardAvoidingView behavior="padding" style={s.todo}>
				<ScrollView
					ref={lista}
					showsVerticalScrollIndicator={false}
					// Al salir el teclado, lo que se escribe queda a la vista.
					onLayout={() => {
						const campo = TextInput.State.currentlyFocusedInput();
						if (campo)
							lista.current?.scrollResponderScrollNativeHandleToKeyboard(
								campo,
								220,
								true
							);
					}}
					contentContainerStyle={[
						s.contenidoSub,
						{ paddingBottom: pie ? 24 : bottom + 32 },
					]}
					keyboardShouldPersistTaps="handled"
				>
					<Cascada quietos={conHeroe ? 1 : 0} espera={conHeroe ? 250 : 0}>
						{children}
					</Cascada>
				</ScrollView>
				{!!pie && <View style={[s.pie, { paddingBottom: bottom + 16 }]}>{pie}</View>}
			</KeyboardAvoidingView>
		</>
	);
}

const estilos = enModos(() =>
	StyleSheet.create({
		todo: { flex: 1 },
		contenido: { paddingTop: 12, paddingHorizontal: 20, gap: SEPARACION },
		contenidoSub: { paddingTop: 12, paddingHorizontal: 20, gap: SEPARACION },
		pie: { gap: 6, paddingTop: 12, paddingHorizontal: 20 },
		titulo: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
		encabezado: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 14,
			paddingTop: 12,
			paddingBottom: 12,
			paddingHorizontal: 20,
		},
	})
);
