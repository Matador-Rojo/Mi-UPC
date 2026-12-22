import { useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConAnimaciones } from './animacion';
import { Dibujo } from './Dibujo';
import { useColores } from './tema';

const LOGO = 52;
/** Alto del espacio escondido sobre el contenido, donde vive el logo. */
const HUECO = 136;
/** Lo que queda abierto mientras late. */
const ABIERTO = 88;
/** Desde aquí el logo se ve entero y empieza a llenarse. */
const ENTERO = 48;
/** Cuánto hay que bajar para que el logo quede lleno y recargue al soltar. */
const PIDE = 116;
const LATIDO = 480;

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
	/** A dónde va por orden de la app. Al cambiarle el rumbo, Android avisa que se detuvo aunque siga en camino. */
	const rumbo = useRef<number | null>(null);
	/** Va en un ref: el final de un movimiento puede llegar antes de que se redibuje y volvería a abrirlo. */
	const abierto = useRef(false);
	const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
	useEffect(() => () => clearTimeout(espera.current), []);

	const ir = (a: number) => {
		donde.current = a;
		rumbo.current = a;
		lista.current?.scrollTo({ y: a, animated: true });
	};
	const acomodar = () => {
		const a = abierto.current ? HUECO - ABIERTO : HUECO;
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
				rumbo.current = null;
				if (!recargando) fijo.setValue(0);
			}}
			onScrollEndDrag={(e) => {
				donde.current = e.nativeEvent.contentOffset.y;
				const pide = !recargando && donde.current <= HUECO - PIDE;
				if (pide) {
					abierto.current = true;
					fijo.setValue(1);
					setRecargando(true);
					if (!cargando) onRecargar();
				}
				// Si soltó con impulso, se acomoda cuando se detenga.
				clearTimeout(espera.current);
				espera.current = setTimeout(acomodar, 60);
			}}
			onMomentumScrollBegin={() => clearTimeout(espera.current)}
			onMomentumScrollEnd={(e) => {
				const para = e.nativeEvent.contentOffset.y;
				if (rumbo.current !== null && Math.abs(para - rumbo.current) > 1) return;
				rumbo.current = null;
				donde.current = para;
				acomodar();
			}}
			keyboardShouldPersistTaps="handled"
		>
			<View style={s.hueco}>
				<LogoQueSeLlena
					y={y}
					fijo={fijo}
					activo={recargando}
					onFin={() => {
						setRecargando(false);
						abierto.current = false;
						acomodar();
						if (!anima) return;
						vuelta.setValue(0);
						Animated.timing(vuelta, {
							toValue: 1,
							delay: 160,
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

/** El logo pálido y, encima, el mismo logo lleno hasta donde llegó el dedo. Al soltar, late una vez. */
function LogoQueSeLlena({
	y,
	fijo,
	activo,
	onFin,
}: {
	y: Animated.Value;
	fijo: Animated.Value;
	activo: boolean;
	onFin: () => void;
}) {
	const { modo, C } = useColores();
	const anima = useContext(ConAnimaciones);
	const [late] = useState(() => new Animated.Value(0));
	const alFinal = useRef(onFin);
	useEffect(() => {
		alFinal.current = onFin;
	});
	// Un latido y se esconde: leer todo Mi UPC toma varios segundos y sigue por detrás.
	useEffect(() => {
		if (!activo) return;
		const latido = Animated.timing(late, {
			toValue: 1,
			duration: LATIDO,
			easing: Easing.linear,
			useNativeDriver: true,
		});
		latido.start(({ finished }) => finished && alFinal.current());
		return () => {
			latido.stop();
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
