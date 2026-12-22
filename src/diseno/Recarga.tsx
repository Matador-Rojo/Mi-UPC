import { useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConAnimaciones } from './animacion';
import { Dibujo } from './Dibujo';
import { useColores } from './tema';

const LOGO = 52;
/** Alto del espacio escondido sobre el contenido, donde vive el logo. */
const HUECO = 136;
/** Lo que queda abierto mientras se actualiza. */
const ABIERTO = 88;
/** Desde aquí el logo se ve entero y empieza a llenarse. */
const ENTERO = 48;
/** Cuánto hay que bajar para que el logo quede lleno y recargue al soltar. */
const PIDE = 116;
const LATIDO = 760;

/**
 * Al deslizar hacia abajo, arriba aparece el logo y se llena con el dedo. Lleno, al soltar se actualiza.
 * El logo está de verdad encima del contenido y la pantalla empieza corrida hasta tapar ese espacio.
 */
export function ConRecarga({
	cargando,
	abajo,
	onRecargar,
	children,
}: {
	cargando: boolean;
	/** Espacio libre al final, para que el menú no tape nada. */
	abajo: number;
	onRecargar: () => void;
	children: ReactNode;
}) {
	const { height } = useWindowDimensions();
	const { top } = useSafeAreaInsets();
	const [alto, setAlto] = useState(height - top);
	const [recargando, setRecargando] = useState(false);
	const lista = useRef<ComponentRef<typeof ScrollView>>(null);
	const [y] = useState(() => new Animated.Value(HUECO));
	const [vuelta] = useState(() => new Animated.Value(0));
	/** En 1 el logo sigue lleno aunque la pantalla vuelva a subir. */
	const [fijo] = useState(() => new Animated.Value(0));
	const anima = useContext(ConAnimaciones);
	/** Dónde quedó la última vez que se detuvo. */
	const donde = useRef(HUECO);
	const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
	useEffect(() => () => clearTimeout(espera.current), []);

	const ir = (a: number) => {
		donde.current = a;
		lista.current?.scrollTo({ y: a, animated: true });
	};
	const acomodar = (abierto: boolean) => {
		const a = abierto ? HUECO - ABIERTO : HUECO;
		if (donde.current < HUECO - 1 && Math.abs(donde.current - a) > 1) ir(a);
	};
	return (
		<Animated.ScrollView
			ref={lista}
			onLayout={(e) => setAlto(e.nativeEvent.layout.height)}
			contentOffset={{ x: 0, y: HUECO }}
			contentContainerStyle={{ minHeight: alto + HUECO, paddingBottom: abajo }}
			// Al subir con impulso se detiene en el título, sin descubrir el logo.
			snapToOffsets={[HUECO]}
			snapToStart={false}
			snapToEnd={false}
			scrollEventThrottle={16}
			showsVerticalScrollIndicator={false}
			onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], {
				useNativeDriver: true,
			})}
			onScrollBeginDrag={() => {
				if (!recargando) fijo.setValue(0);
			}}
			onScrollEndDrag={(e) => {
				donde.current = e.nativeEvent.contentOffset.y;
				const pide = !recargando && donde.current <= HUECO - PIDE;
				if (pide) {
					fijo.setValue(1);
					setRecargando(true);
					if (!cargando) onRecargar();
				}
				// Si soltó con impulso, se acomoda cuando se detenga.
				clearTimeout(espera.current);
				espera.current = setTimeout(() => acomodar(pide || recargando), 60);
			}}
			onMomentumScrollBegin={() => clearTimeout(espera.current)}
			onMomentumScrollEnd={(e) => {
				donde.current = e.nativeEvent.contentOffset.y;
				acomodar(recargando);
			}}
			keyboardShouldPersistTaps="handled"
		>
			<View style={s.hueco}>
				<LogoQueSeLlena
					y={y}
					fijo={fijo}
					activo={recargando}
					cargando={cargando}
					onFin={() => {
						setRecargando(false);
						acomodar(false);
						if (!anima) return;
						vuelta.setValue(0);
						Animated.timing(vuelta, {
							toValue: 1,
							delay: 220,
							duration: 460,
							useNativeDriver: true,
						}).start();
					}}
				/>
			</View>
			<Animated.View
				style={{
					transform: [
						{
							translateY: vuelta.interpolate({
								inputRange: [0, 0.25, 0.6, 1],
								outputRange: [0, -9, 5, 0],
							}),
						},
					],
				}}
			>
				{children}
			</Animated.View>
		</Animated.ScrollView>
	);
}

/** El logo pálido y, encima, el mismo logo lleno hasta donde llegó el dedo. Mientras se actualiza, late. */
function LogoQueSeLlena({
	y,
	fijo,
	activo,
	cargando,
	onFin,
}: {
	y: Animated.Value;
	fijo: Animated.Value;
	activo: boolean;
	cargando: boolean;
	onFin: () => void;
}) {
	const { modo, C } = useColores();
	const anima = useContext(ConAnimaciones);
	const [late] = useState(() => new Animated.Value(0));
	const ahora = useRef({ cargando, onFin });
	useEffect(() => {
		ahora.current = { cargando, onFin };
	});
	useEffect(() => {
		if (!activo) return;
		const latir = () => {
			late.setValue(0);
			Animated.timing(late, {
				toValue: 1,
				duration: LATIDO,
				easing: Easing.linear,
				useNativeDriver: true,
			}).start(({ finished }) => {
				if (!finished) return;
				if (ahora.current.cargando) latir();
				else ahora.current.onFin();
			});
		};
		latir();
		return () => {
			late.stopAnimation();
			late.setValue(0);
		};
	}, [activo, late]);

	const color = modo === 'rojo' || modo === 'negro' ? '#FFFFFF' : C.rojo;
	const bajado = (desde: number, hasta: number) =>
		y.interpolate({
			inputRange: [HUECO - hasta, HUECO - desde],
			outputRange: [1, 0],
			extrapolate: 'clamp',
		});
	const lleno = Animated.add(bajado(ENTERO, PIDE), fijo);
	const sube = (de: number) =>
		lleno.interpolate({ inputRange: [0, 1], outputRange: [de, 0], extrapolate: 'clamp' });
	return (
		<Animated.View
			style={{
				opacity: bajado(4, 24),
				transform: [
					// Siempre al centro de lo que ya se abrió, y crece con ese espacio para no salir cortado.
					{ translateY: Animated.multiply(y, 0.5) },
					{
						scale: y.interpolate({
							inputRange: [HUECO - ENTERO - 16, HUECO],
							outputRange: [1, 0.1],
							extrapolate: 'clamp',
						}),
					},
					{
						scale: late.interpolate({
							inputRange: [0, 0.35, 0.8, 1],
							outputRange: anima ? [1, 1.16, 1, 1] : [1, 1, 1, 1],
						}),
					},
				],
			}}
		>
			<Dibujo n="logo" tam={LOGO} color={color} style={s.palido} />
			{/* La ventana sube y el logo baja lo mismo: se queda quieto y solo se descubre. */}
			<Animated.View style={[s.ventana, { transform: [{ translateY: sube(LOGO) }] }]}>
				<Animated.View style={{ transform: [{ translateY: sube(-LOGO) }] }}>
					<Dibujo n="logo" tam={LOGO} color={color} />
				</Animated.View>
			</Animated.View>
		</Animated.View>
	);
}

const s = StyleSheet.create({
	hueco: { height: HUECO, alignItems: 'center', justifyContent: 'center' },
	palido: { opacity: 0.3 },
	ventana: { position: 'absolute', width: LOGO, height: LOGO, overflow: 'hidden' },
});
